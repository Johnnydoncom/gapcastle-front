"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useWallet, useProviders, useServiceApis, usePaymentGateways, useServices, useBillBeneficiaries, usePriceQuote, useIdentityGate, type BillApiOption, type BillBeneficiary } from "@/hooks/useGapcastle";
import { IdentityRequiredGate } from "@/components/IdentityRequiredGate";
import { newIdempotencyKey } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { formatNaira } from "@/lib/format";
import {
  CheckCircle2, Loader2, Wallet, Copy, Check,
  Zap, GraduationCap, Tv, Smartphone, ShieldCheck, Globe, Droplets, Flame, KeyRound, Download,
  FileText, BookmarkPlus,
} from "lucide-react";
import { toast } from "sonner";
import { serviceRegistry } from "@/lib/services/registry";
import { DynamicFormFields } from "@/components/DynamicFormFields";
import { BeneficiarySelect } from "@/components/BeneficiarySelect";
import { ReviewAndPay, type OrderSummaryItem } from "@/components/ReviewAndPay";
import { openGatewayModal } from "@/lib/gateway-sdk";
import { TransactionPinDialog } from "@/components/TransactionPinDialog";
import { FlowHeader } from "@/components/FlowHeader";
import { FlowAside } from "@/components/FlowAside";
import { useStepHistory } from "@/hooks/useStepHistory";
import { TransactionPinError, assertPinAccepted } from "@/lib/transaction-pin";
import { assertEmailVerified } from "@/lib/email-verification";
import { getDeliveryDisplayInfo, getDeliveryColorClasses, formatTokenDisplay } from "@/lib/delivery-display";
import { useEmailVerificationGate } from "@/hooks/useEmailVerificationGate";

const deliveryIcons = { Zap, GraduationCap, Tv, Smartphone, ShieldCheck, Globe, Droplets, Flame, KeyRound } as const;

export interface ServiceFlowProps {
  category: string;
  title?: string;
  initialProviders?: any[];
  /** Bill APIs for a service whose customer chooses one (Credit Check). */
  initialApis?: BillApiOption[];
  initialWallet?: any;
  [key: string]: any; // To allow legacy props without TS errors
}

export function ServiceFlow({ category, title: overrideTitle, initialProviders, initialApis, initialWallet }: ServiceFlowProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const { data: wallet } = useWallet(initialWallet);
  const { data: services = [], isSuccess: servicesLoaded } = useServices();

  const config = serviceRegistry[category];
  const groupSlug = config?.slug || category;

  // Credit Check lets the customer choose the bill API (bureau). Everything
  // else keeps the backend's priority routing and never asks.
  const usesApiSelection = !!config?.fields?.some((f) => f.type === "api_grid");
  const { data: billApis = [] } = useServiceApis(groupSlug, initialApis, usesApiSelection);

  const { control, handleSubmit, watch, setValue, clearErrors, formState: { errors }, reset } = useForm({
    resolver: config ? zodResolver(config.schema) : undefined,
    defaultValues: config?.defaultValues || {},
  });

  const billApi: string | undefined = usesApiSelection ? (watch("billApi") || undefined) : undefined;
  // The server-rendered list is the default API's, so it only seeds the
  // query for that API — never one the customer switched to.
  const providersSeed = !billApi || billApi === (initialApis?.[0]?.slug ?? billApis[0]?.slug)
    ? initialProviders
    : undefined;
  const { data: providers = [], isLoading: providersLoading } = useProviders(groupSlug, providersSeed, billApi);

  // Default to the first (highest-priority) API until the customer picks one.
  useEffect(() => {
    if (usesApiSelection && billApis.length > 0 && !billApi) {
      setValue("billApi", billApis[0].slug);
    }
  }, [usesApiSelection, billApis, billApi, setValue]);

  // cashback_percentage for this service (from the /services endpoint)
  const currentService = (services as any[]).find((s: any) => s.slug === groupSlug);
  const cashbackPct = Number(currentService?.cashback_percentage ?? 0);
  // Services an admin restricted to identity-verified customers (Credit Check).
  const identityGate = useIdentityGate(currentService);

  const providerId = watch("providerId");
  const amount = watch("amount");
  const identifier = watch("identifier");
  const planName = watch("planName");
  const phone = watch("phone");

  const products = providers.find((p: any) => p.id === providerId)?.products || [];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);

  /*
   * Seed the account holder's own details so they are not retyped on every
   * purchase. These three always describe the buyer — a name to put on the
   * request, an address to deliver to, a number to reach them on — so the
   * session already knows them.
   *
   * Only empty fields are touched, so an edit is never overwritten, and only
   * fields this service actually declares are set: writing an unknown key
   * would leak it into the purchase metadata. Runs again when the session
   * hydrates (it is null on first paint) and when "Pay Another" resets the
   * form back to step 1.
   */
  useEffect(() => {
    const user = session?.user as any;
    if (!user || !config?.fields || step !== 1) return;

    const prefill: Record<string, string | undefined> = {
      consumer_name: user.name,
      email: user.email,
      phone: user.phone,
    };

    for (const [field, value] of Object.entries(prefill)) {
      if (!value) continue;
      if (!config.fields.some((f: any) => f.name === field)) continue;
      const current = watch(field as any);
      if (current === undefined || current === null || current === "") {
        setValue(field as any, value);
      }
    }
    // Depends on the values themselves rather than the session object, whose
    // identity can change between renders. Re-running on that would refill a
    // field the user had deliberately cleared.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    (session?.user as any)?.name,
    (session?.user as any)?.email,
    (session?.user as any)?.phone,
    config?.slug,
    step,
  ]);
  const [resultTxn, setResultTxn] = useState<any>(null);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [verifiedData, setVerifiedData] = useState<any>(null);
  const [tokenCopied, setTokenCopied] = useState(false);
  const [formValues, setFormValues] = useState<any>(null);
  // Priced on the review step exactly as the purchase will be, so a plan whose
  // price changed since it was listed is refused here rather than at payment.
  const { data: priceQuote, isFetching: quoteLoading, error: quoteError } = usePriceQuote(step === 2 && formValues ? {
    serviceSlug: groupSlug,
    providerId: formValues.providerId,
    productId: formValues.planId || null,
    amount: Number(formValues.amount),
  } : null);
  /** Human-readable status shown below the Pay button while the modal / poll is active */
  const [paymentStatusLabel, setPaymentStatusLabel] = useState<string | null>(null);
  /** Live status of the transaction on the receipt screen: processing | successful | failed */
  const [txnStatus, setTxnStatus] = useState<"processing" | "successful" | "failed">("processing");
  const [txnErrorMessage, setTxnErrorMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /*
   * Saved beneficiaries. The list is shared with BeneficiarySelect through
   * the react-query cache, so this is not a second request.
   */
  const { data: beneficiaryData } = useBillBeneficiaries(config?.slug);
  const [saveBeneficiary, setSaveBeneficiary] = useState(true);
  /** Optional name for a newly saved recipient ("Mum", "Office meter"). */
  const [beneficiaryNickname, setBeneficiaryNickname] = useState("");
  /** Bumped on each pick so DynamicFormFields re-verifies the chosen meter/smartcard. */
  const [autoVerifyRequest, setAutoVerifyRequest] = useState(0);
  // The saved recipient the form currently describes, if any. Derived from
  // the values rather than remembered, so editing the number un-highlights it.
  const matchedBeneficiary = findMatchingBeneficiary(beneficiaryData?.items, providerId, identifier, phone);

  // The field that names who is being paid on the selected provider. It
  // becomes a combobox offering that provider's saved beneficiaries.
  const selectedProvider = providers.find((p: { id: number }) => p.id === providerId) as
    { id: number; name?: string; slug?: string } | undefined;
  const recipientField = typeof config?.recipientField === "function"
    ? config.recipientField({ providerSlug: selectedProvider?.slug })
    : config?.recipientField;
  const recipientBeneficiaries = useMemo(
    () => recipientField && beneficiaryData?.supported
      ? (beneficiaryData.items ?? []).filter((b) =>
          b.bill_provider_id === providerId && b.details?.[recipientField] !== undefined)
      : [],
    [beneficiaryData, providerId, recipientField],
  );

  // Auto-select first provider by default
  useEffect(() => {
    if (providers.length > 0 && !providerId) {
      setValue("providerId", providers[0].id);
      // The provider grid is hidden when a chosen API serves one provider,
      // so its slug (which picks the bureau's form fields) is set here.
      if (usesApiSelection) setValue("providerSlug", providers[0].slug ?? "");
    }
  }, [providers, providerId, setValue, usesApiSelection]);

  const { data: gateways = [] } = usePaymentGateways();
  const [selectedGatewayId, setSelectedGatewayId] = useState<number | null>(null);

  // Auto-select wallet if available
  useEffect(() => {
    if (gateways.length > 0 && !selectedGatewayId) {
      const walletGateway = gateways.find((g: any) => g.slug === 'wallet');
      if (walletGateway) setSelectedGatewayId(walletGateway.id);
      else setSelectedGatewayId(gateways[0].id);
    }
  }, [gateways, selectedGatewayId]);

  // Blocks a second payment starting before the first has re-rendered the button.
  const payingRef = useRef(false);
  const [pinOpen, setPinOpen] = useState(false);
  const ensureEmailVerified = useEmailVerificationGate();

  // Clean up polling on unmount
  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  /** Back to a blank form after a finished payment ("Done" / "Pay Another"). */
  const resetFlow = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setStep(1);
    reset(config?.defaultValues || {});
    setVerifiedData(null);
    setResultTxn(null);
    setTxnStatus("processing");
    setSaveBeneficiary(true);
    setBeneficiaryNickname("");
  };

  // Back (app bar, gesture, hardware) from Review returns to the details with
  // everything still filled in; from the receipt it starts a fresh payment.
  const returnToStart = useStepHistory(step, () => {
    if (step === 3) {
      resetFlow();
      return;
    }
    setPinOpen(false);
    setStep(1);
  });

  if (!config) {
    return <div className="p-8 text-center text-destructive font-semibold">Service configuration not found for: {category}</div>;
  }

  // /services lists only active services, so one missing from it has been
  // deactivated by an admin. A finished transaction's result still shows.
  if (servicesLoaded && !currentService && step !== 3) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16 text-center">
        <h1 className="text-xl font-bold">{overrideTitle || config.title} is unavailable</h1>
        <p className="text-sm text-muted-foreground">This service is not available right now. Please check back soon.</p>
        <Button variant="outline" onClick={() => router.push("/account/services")}>See available services</Button>
      </div>
    );
  }

  if (step !== 3 && identityGate.checking) {
    return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  }

  if (step !== 3 && identityGate.blocked) {
    return <IdentityRequiredGate serviceName={overrideTitle || config.title} identity={identityGate.identity} />;
  }

  const balance = Number(wallet?.balance ?? 0);
  const title = overrideTitle || config.title;
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://gapcastle.test/api/v1";

  const onReview = (data: any) => {
    setFormValues(data);
    setStep(2);
  };

  /**
   * Fill the form from a saved beneficiary. Only fields this service declares
   * are written: purchase metadata is spread from the form values, so an
   * unknown key would leak into the payload.
   */
  const applyBeneficiary = (beneficiary: BillBeneficiary) => {
    const provider = providers.find((p: { id: number }) => p.id === beneficiary.bill_provider_id);
    if (!provider) return;

    const declared = new Set([
      ...Object.keys(config.defaultValues ?? {}),
      ...config.fields.map((f) => f.name),
    ]);
    const details = beneficiary.details ?? {};

    setVerifiedData(null);
    // Mirrors ProviderSelect's onValueChange: a new provider invalidates the plan.
    setValue("providerId", provider.id);
    setValue("providerSlug", provider.slug ?? "");
    setValue("planId", undefined);
    setValue("planName", undefined);
    setValue("variationCode", undefined);

    // A recipient saved without an identifier (Showmax, WAEC and Spectranet
    // are paid to a phone) must not inherit the previous pick's smartcard or
    // profile ID, which would otherwise be sent as the customer.
    if (declared.has("identifier") && !("identifier" in details)) {
      setValue("identifier", config.defaultValues?.identifier ?? "");
    }

    for (const [field, value] of Object.entries(details)) {
      if (declared.has(field)) setValue(field, value);
    }

    // Repeat the last amount where the customer types one; plan-priced
    // services derive it from the plan instead.
    const amountField = config.fields.find((f) => f.name === "amount");
    const amountIsFreeForm = !!amountField && !amountField.readonly
      && (amountField.type === "number" || amountField.type === "amount_quick_select");
    if (amountIsFreeForm && beneficiary.last_amount) {
      setValue("amount", Number(beneficiary.last_amount));
    } else if (!amountIsFreeForm && declared.has("amount")) {
      setValue("amount", "");
    }

    clearErrors();
    // Education re-fetches its plan list on the provider change; verifying a
    // JAMB profile at the same moment would race it for verifiedData.
    if (groupSlug !== "education") setAutoVerifyRequest((n) => n + 1);
  };

  /**
   * Poll GET /transactions/{reference}/status until the transaction leaves the
   * processing state, then update UI accordingly.
   */
  const pollTransactionStatus = (reference: string, token: string, txnSnapshot: any) => {
    let attempts = 0;
    let consecutiveErrors = 0;
    const MAX_ATTEMPTS = 36; // 3 minutes at 5-second intervals
    const MAX_ERRORS = 3;

    pollRef.current = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch(`${API_URL}/transactions/${reference}/status`, {
          headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        });

        if (!res.ok) {
          consecutiveErrors++;
          if (consecutiveErrors >= MAX_ERRORS) {
            clearInterval(pollRef.current!);
            // Don't mark failed — we simply stop polling. Receipt stays in processing state
            // with a note that the user should check history.
          }
          return;
        }

        consecutiveErrors = 0;
        const data = await res.json();
        const status = (data?.data?.status ?? "") as string;
        const errorMessage = (data?.data?.error_message ?? "") as string;
        const latestData = data?.data ?? {};

        if (status === "successful") {
          clearInterval(pollRef.current!);
          // Merge the fresh server data into resultTxn so the receipt shows token/details
          setResultTxn((prev: any) => ({ ...prev, ...txnSnapshot, ...latestData, status }));
          setTxnStatus("successful");
          qc.invalidateQueries({ queryKey: ["wallet"] });
          qc.invalidateQueries({ queryKey: ["transactions"] });
          qc.invalidateQueries({ queryKey: ["billBeneficiaries"] });
        } else if (status === "failed") {
          clearInterval(pollRef.current!);
          setTxnStatus("failed");
          setTxnErrorMessage(errorMessage || "Your payment could not be processed.");
          qc.invalidateQueries({ queryKey: ["wallet"] });
          qc.invalidateQueries({ queryKey: ["transactions"] });
        }
        // pending_payment / processing → keep polling silently
      } catch {
        consecutiveErrors++;
        if (consecutiveErrors >= MAX_ERRORS) {
          clearInterval(pollRef.current!);
        }
      }
    }, 5000);
  };

  /**
   * A wallet payment first opens the PIN dialog, which calls back here with
   * the PIN. A PIN refusal is rethrown for the dialog to show.
   */
  const handlePay = async (pin?: string) => {
    // Before the PIN or a gateway checkout: the API refuses unverified new sign-ups.
    if (!pin && !ensureEmailVerified("spend")) return;
    const selectedGateway = gateways.find((g: any) => g.id === selectedGatewayId);
    if (selectedGateway?.slug === 'wallet' && Number(priceQuote?.total ?? formValues.amount) > balance) {
      return toast.error("Insufficient wallet balance. Fund your wallet or select another payment method.");
    }
    if (selectedGateway?.slug === 'wallet' && !pin) {
      setPinOpen(true);
      return;
    }
    if (payingRef.current) return;
    payingRef.current = true;

    setSubmitting(true);
    setPaymentStatusLabel(null);
    try {
      const token = session?.accessToken;
      if (!token) throw new Error("Session expired. Please log in again.");

      // ── Step 1: create the transaction on the backend ──────────────────────
      // Some services don't collect an identifier (e.g. education/WAEC — the
      // Ringo WAB payload has no customer field). The backend still requires a
      // non-empty `customer` for its own records, so fall back to the user's
      // phone, then email (always present), so the purchase never fails
      // validation on an empty customer.
      const userPhone = (session?.user as any)?.phone ?? "";
      const { billApi: selectedBillApi, ...metadataValues } = formValues;
      const payload: any = {
        bill_service_slug: groupSlug,
        bill_provider_id: formValues.providerId,
        bill_product_id: formValues.planId || null,
        customer: formValues.identifier || formValues.phone || userPhone || (session?.user as any)?.email || "N/A",
        amount: Number(formValues.amount),
        // Forward the verified customer name (from meter/smartcard lookup) so
        // providers that require it on purchase (e.g. Ringo DSTV/GOTV) get it.
        metadata: { ...metadataValues, customer_name: verifiedData?.customer_name ?? verifiedData?.name },
        // The bill API the customer chose (Credit Check) processes the bill.
        ...(usesApiSelection && selectedBillApi ? { bill_api_slug: selectedBillApi } : {}),
        payment_gateway_id: selectedGateway?.slug === 'wallet' ? null : selectedGatewayId,
        transaction_pin: pin,
        // An already-saved recipient is always refreshed; a new one only if
        // the customer left "Save as beneficiary" on.
        save_beneficiary: matchedBeneficiary ? true : saveBeneficiary,
        // Names a new recipient; an already-saved one is renamed from its list instead.
        ...(!matchedBeneficiary && saveBeneficiary && beneficiaryNickname.trim()
          ? { beneficiary_nickname: beneficiaryNickname.trim() }
          : {}),
        idempotency_key: newIdempotencyKey(),
      };

      const res = await fetch(`${API_URL}/transactions/purchase`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await res.json();
      if (res.status === 401) {
        if (typeof window !== "undefined") signOut({ callbackUrl: "/login" });
        throw new Error("Session expired.");
      }
      assertEmailVerified(result);
      assertPinAccepted(result);
      if (!res.ok) throw new Error(result.message || "Payment failed");

      // ── Step 2a: wallet pay — done immediately ─────────────────────────────
      if (selectedGateway?.slug === 'wallet') {
        const txnData = result.data || result;
        setResultTxn(txnData);
        setSubmitting(false);
        setStep(3);

        // The provider can refuse a purchase outright (e.g. a Maximum Demand
        // meter); show its reason now rather than polling for it.
        if (txnData.status === "failed") {
          setTxnStatus("failed");
          setTxnErrorMessage(txnData.error_message || "Your payment could not be processed.");
          qc.invalidateQueries({ queryKey: ["wallet"] });
          qc.invalidateQueries({ queryKey: ["transactions"] });
          return;
        }

        setTxnStatus(txnData.status === "successful" ? "successful" : "processing");

        if (txnData.status !== "successful") {
          qc.invalidateQueries({ queryKey: ["wallet"] });
          qc.invalidateQueries({ queryKey: ["transactions"] });
          pollTransactionStatus(txnData.reference, token as string, txnData);
        } else {
          qc.invalidateQueries({ queryKey: ["wallet"] });
          qc.invalidateQueries({ queryKey: ["transactions"] });
          qc.invalidateQueries({ queryKey: ["billBeneficiaries"] });
        }
        return;
      }

      // ── Step 2b: gateway pay — open inline modal ───────────────────────────
      const txnData = result.data;
      const { payment_url, access_code, reference } = txnData;

      setPaymentStatusLabel("Opening payment modal…");

      // Use the user profile email from session; fall back to identifier if it looks like an email
      const userEmail =
        (session?.user as any)?.email ??
        (formValues.identifier?.includes("@") ? formValues.identifier : `user-${reference}@gapcastle.ng`);

      const gatewayResult = await openGatewayModal({
        gatewaySlug: selectedGateway!.slug,
        reference,
        accessCode: access_code ?? "",
        paymentUrl: payment_url ?? null,
        // What the gateway's checkout charges: the bill amount plus any gateway
        // charges (Flutterwave), from the server. Never displayed in the app.
        amount: Number(txnData.checkout_amount ?? txnData.total ?? formValues.amount),
        email: userEmail,
        name: (session?.user as any)?.name ?? undefined,
        phone: (session?.user as any)?.phone ?? undefined,
        publicKey: selectedGateway!.public_key ?? "",
        sdkConfig: selectedGateway!.sdk_config ?? {},
        currency: "NGN",
      });

      // ── Step 3: handle modal result ────────────────────────────────────────
      if (gatewayResult.status === "cancelled") {
        // The user dismissed the modal; the backend transaction stays as pending_payment.
        // Webhook will eventually process it if the gateway actually captured the payment.
        setSubmitting(false);
        setPaymentStatusLabel(null);
        toast.info("Payment cancelled. Your order has not been processed.");
        return;
      }

      if (gatewayResult.status === "error") {
        throw new Error(gatewayResult.message);
      }

      // ── Step 4: verify payment with backend ───────────────────────────────
      setPaymentStatusLabel("Verifying payment…");
      // Gateways that mint their own transaction id (ALATPay) return it here so
      // the backend can verify against the id the gateway actually knows.
      const gatewayReference = gatewayResult.status === "success" ? gatewayResult.gatewayReference : undefined;
      const verifyRes = await fetch(`${API_URL}/transactions/verify`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ reference, gateway_reference: gatewayReference }),
      });
      const verifyData = await verifyRes.json();
      const verifiedStatus = verifyData?.data?.status ?? "";

      // ── Step 5: show receipt immediately, poll in background ─────────────
      // Whether the bill is already delivered or still queuing, we show the
      // receipt screen right away so the user is never blocked.
      setResultTxn({ ...txnData, ...verifyData?.data });
      setTxnStatus(verifiedStatus === "successful" ? "successful" : "processing");
      setSubmitting(false);
      setPaymentStatusLabel(null);
      setStep(3);

      if (verifiedStatus !== "successful") {
        // Start silent background polling — the receipt screen will update live.
        qc.invalidateQueries({ queryKey: ["wallet"] });
        qc.invalidateQueries({ queryKey: ["transactions"] });
        pollTransactionStatus(reference, token as string, txnData);
      } else {
        qc.invalidateQueries({ queryKey: ["wallet"] });
        qc.invalidateQueries({ queryKey: ["transactions"] });
        qc.invalidateQueries({ queryKey: ["billBeneficiaries"] });
      }

    } catch (error: any) {
      setSubmitting(false);
      setPaymentStatusLabel(null);
      if (error instanceof TransactionPinError) throw error;
      toast.error(error.message);
    } finally {
      payingRef.current = false;
    }
  };


  if (step === 3 && resultTxn) {
    const isProcessing = txnStatus === "processing";
    const isFailed = txnStatus === "failed";
    const isSuccess = txnStatus === "successful";
    const provider = providers.find((p: any) => p.id === (resultTxn.bill_provider_id ?? formValues?.providerId));
    const providerName = provider?.name ?? resultTxn.provider_name ?? formValues?.providerId;
    const customerId = resultTxn.customer ?? formValues?.identifier;
    const tokenValue = resultTxn.token ?? resultTxn.metadata?.token ?? null;
    const certUrl = resultTxn.cert_url ?? resultTxn.metadata?.content?.transactions?.Certificate_Url ?? null;
    const serviceGroup = resultTxn.service_group ?? config?.slug ?? category;
    const deliveryInfo = getDeliveryDisplayInfo(serviceGroup);
    const colorClasses = getDeliveryColorClasses(deliveryInfo.color);
    const DeliveryIcon = deliveryIcons[deliveryInfo.icon];
    const formattedToken = tokenValue ? formatTokenDisplay(tokenValue, serviceGroup) : null;

    const isPinArray = Array.isArray(tokenValue);

    const copyToken = async () => {
      if (!tokenValue) return;
      const text = isPinArray ? (tokenValue as string[]).join("\n") : (tokenValue as string);
      await navigator.clipboard.writeText(text);
      setTokenCopied(true);
      setTimeout(() => setTokenCopied(false), 2500);
    };

    // Credit reports are delivered as a PDF the API holds on the user's behalf,
    // so the file needs an authenticated request rather than a plain link the
    // way an insurance certificate does.
    const downloadReport = async () => {
      const token = session?.accessToken;
      if (!token || !resultTxn?.id) return;

      setDownloadingReport(true);
      try {
        const res = await fetch(`${API_URL}/transactions/${resultTxn.id}/download-report`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("The report could not be downloaded.");

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Report_${resultTxn.reference ?? resultTxn.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } catch (err: any) {
        toast.error(err?.message || "Could not download the report. Find it under Transactions.");
      } finally {
        setDownloadingReport(false);
      }
    };

    return (
      <div className="mx-auto max-w-md py-2 animate-in fade-in zoom-in duration-300 md:mx-0 md:py-2">
        <div className="rounded-2xl border bg-card shadow-card relative overflow-hidden">

          {/* ── Colour band at top changes with status ── */}
          <div className={[
            "h-2 w-full",
            isProcessing ? "bg-gradient-to-r from-amber-400 via-orange-400 to-amber-400 animate-pulse" : "",
            isSuccess ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "",
            isFailed ? "bg-destructive" : "",
          ].join(" ")} />

          <div className="p-6 sm:p-8 text-center">

            {/* ── Status icon ── */}
            {isProcessing && (
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/10 ring-8 ring-amber-500/5">
                <div className="h-10 w-10 rounded-full border-4 border-amber-500 border-t-transparent animate-spin" />
              </div>
            )}
            {isSuccess && (
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500 ring-8 ring-emerald-500/5">
                <CheckCircle2 className="h-10 w-10" />
              </div>
            )}
            {isFailed && (
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5">
                <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <path strokeLinecap="round" d="M12 8v4m0 4h.01" strokeWidth="2" />
                </svg>
              </div>
            )}

            {/* ── Headline ── */}
            {isProcessing && (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight">Payment Received!</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your payment was confirmed. We&apos;re now delivering your purchase&#8202;—&#8202;this usually takes a few seconds.
                </p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Processing in background
                </div>
              </>
            )}
            {isSuccess && (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight text-emerald-600">Delivered!</h2>
                <p className="mt-2 text-sm text-muted-foreground">Your purchase has been delivered successfully.</p>
              </>
            )}
            {isFailed && (
              <>
                <h2 className="text-2xl font-extrabold tracking-tight text-destructive">Delivery Failed</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {txnErrorMessage ?? "We could not deliver your bill. Your wallet will be refunded automatically."}
                </p>
              </>
            )}

            {/* ── Receipt card ── */}
            <div className="mt-6 rounded-xl border border-border bg-muted/30 p-5 text-left text-sm shadow-sm">
              <div className="flex flex-col space-y-3">

                {/* Amount — always shown */}
                <div className="flex justify-between items-center pb-3 border-b border-dashed border-border">
                  <span className="text-muted-foreground font-medium">Amount Paid</span>
                  <span className="text-2xl font-black">{formatNaira(resultTxn.amount ?? formValues?.amount)}</span>
                </div>

                {providerName && <Row label="Provider" value={<span className="font-semibold">{providerName}</span>} />}
                {customerId && <Row label="Customer" value={<span className="font-medium">{customerId}</span>} />}
                {(formValues?.planName || resultTxn.product_name) && (
                  <Row label="Plan" value={formValues?.planName || resultTxn.product_name} />
                )}

                {/* ── Service-aware delivery result ── */}
                {isSuccess && tokenValue && (
                  <div className={`mt-3 rounded-xl border-2 ${colorClasses.border} ${colorClasses.borderDark} ${colorClasses.bg} ${colorClasses.bgDark} p-5 text-center relative overflow-hidden`}>
                    {/* Decorative top accent */}
                    <div className={`absolute inset-x-0 top-0 h-1 ${colorClasses.bg === 'bg-amber-50' ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-400' : colorClasses.bg === 'bg-emerald-50' ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-400' : colorClasses.bg === 'bg-blue-50' ? 'bg-gradient-to-r from-blue-400 via-sky-400 to-blue-400' : colorClasses.bg === 'bg-violet-50' ? 'bg-gradient-to-r from-violet-400 via-purple-400 to-violet-400' : colorClasses.bg === 'bg-sky-50' ? 'bg-gradient-to-r from-sky-400 via-blue-400 to-sky-400' : colorClasses.bg === 'bg-cyan-50' ? 'bg-gradient-to-r from-cyan-400 via-teal-400 to-cyan-400' : 'bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-400'}`} />

                    {/* Icon + Label */}
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${colorClasses.iconBg} ${colorClasses.iconBgDark}`}>
                        <DeliveryIcon className={`h-4 w-4 ${colorClasses.text} ${colorClasses.textDark}`} />
                      </div>
                      <p className={`text-[11px] font-bold uppercase tracking-widest ${colorClasses.text} ${colorClasses.textDark}`}>
                        {deliveryInfo.label}
                      </p>
                    </div>

                    {/* Token / PIN value — single string or multiple PINs (e.g. WAEC) */}
                    {isPinArray ? (
                      <div className="space-y-2 text-left">
                        {(tokenValue as string[]).map((pin, i) => (
                          <div key={i} className="rounded-lg bg-white/50 dark:bg-black/20 px-3 py-2">
                            <p className={`text-[10px] font-semibold uppercase tracking-widest mb-1 ${colorClasses.textMuted}`}>
                              PIN {i + 1}
                            </p>
                            <p className={`text-sm font-mono font-black tracking-[0.08em] ${colorClasses.text} ${colorClasses.textDark} select-all break-all`}>
                              {pin}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className={`text-base font-mono font-black tracking-[0.1em] leading-relaxed ${colorClasses.text} ${colorClasses.textDark} select-all break-all`}>
                        {formattedToken}
                      </p>
                    )}

                    {/* Hint text */}
                    <p className={`mt-2 text-[10px] ${colorClasses.textMuted} font-medium`}>
                      {deliveryInfo.hint}
                    </p>

                    {/* Copy button */}
                    <button
                      onClick={copyToken}
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${tokenCopied
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        : `${colorClasses.iconBg} ${colorClasses.iconBgDark} ${colorClasses.text} ${colorClasses.textDark} hover:opacity-80`
                        }`}
                    >
                      {tokenCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {tokenCopied ? "Copied!" : "Copy code"}
                    </button>
                  </div>
                )}

                {/* Processing placeholder */}
                {isProcessing && (
                  <div className="mt-3 rounded-xl border-2 border-dashed border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-amber-950/20 p-4 text-center">
                    <div className="flex items-center justify-center gap-2 mb-1">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                      <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Awaiting delivery</p>
                    </div>
                    <p className="text-[10px] text-amber-500/80">Your {deliveryInfo.label.toLowerCase()} will appear here once delivered</p>
                  </div>
                )}

                {/* Insurance certificate download */}
                {certUrl && (
                  <div className="mt-3 rounded-xl border-2 border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 p-5 text-center">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 dark:bg-teal-900/40">
                        <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700 dark:text-teal-300">
                        Insurance Certificate
                      </p>
                    </div>
                    <a
                      href={certUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      Download Certificate
                    </a>
                  </div>
                )}

                {/* Credit report download. The API reported the PDF via
                    has_report, but this screen used to render nothing for it,
                    so the only way to reach a report was to hunt for the
                    transaction under Transactions and open its detail modal. */}
                {isSuccess && resultTxn.has_report && (
                  <div className="mt-3 rounded-xl border-2 border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/30 p-5 text-center">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 dark:bg-violet-900/40">
                        <FileText className="h-4 w-4 text-violet-700 dark:text-violet-300" />
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
                        Credit Report
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadReport}
                      disabled={downloadingReport}
                      className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:opacity-60"
                    >
                      {downloadingReport
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Download className="h-4 w-4" />}
                      {downloadingReport ? "Preparing…" : "Download Report"}
                    </button>
                    <p className="mt-2 text-[10px] text-violet-500/80">
                      Also available any time under Transactions
                    </p>
                  </div>
                )}

                <Row
                  label="Reference"
                  value={<span className="font-mono text-xs bg-muted px-2 py-1 rounded select-all">{resultTxn.reference ?? formValues?.reference}</span>}
                />

                {/* Status badge */}
                <div className="flex justify-between items-center pt-1">
                  <span className="text-muted-foreground font-medium">Status</span>
                  {isProcessing && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/30 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400"><span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />Processing</span>}
                  {isSuccess && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 className="h-3 w-3" />Delivered</span>}
                  {isFailed && <span className="inline-flex items-center gap-1 rounded-full bg-red-100 dark:bg-red-900/30 px-2.5 py-0.5 text-xs font-semibold text-destructive">Failed</span>}
                </div>
              </div>
            </div>

            {/* ── Actions ── */}
            <div className="mt-6 flex gap-3">
              <Button
                variant="outline"
                className="h-12 flex-1 font-semibold md:h-10"
                onClick={() => router.replace("/account/transactions")}
              >
                View History
              </Button>
              {isFailed ? (
                <Button
                  className="h-12 flex-1 font-semibold bg-destructive hover:bg-destructive/90 md:h-10"
                  onClick={() => { setStep(2); setTxnStatus("processing"); setTxnErrorMessage(null); }}
                >
                  Try Again
                </Button>
              ) : (
                <Button
                  className="h-12 flex-1 font-semibold md:h-10"
                  onClick={returnToStart}
                >
                  {isProcessing ? "Pay Another" : "Done"}
                </Button>
              )}
            </div>

            {/* ── Processing footnote ── */}
            {isProcessing && (
              <p className="mt-4 text-[11px] text-muted-foreground leading-relaxed">
                This screen updates automatically. You can safely navigate away — we&apos;ll deliver your bill in the background and you can track progress in your transaction history.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    // Phones: a full-bleed screen under the app bar. md+: a card, with a help panel beside it on xl.
    <div className="xl:flex xl:items-start xl:gap-6">
    <div className="-mx-4 -mb-[calc(1rem+env(safe-area-inset-bottom))] -mt-4 max-w-2xl md:mx-0 md:mb-0 md:mt-0 md:w-full md:space-y-4">
      <div className="flex min-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] flex-col bg-card md:block md:min-h-0 md:rounded-3xl md:border md:pb-8 md:shadow-card">
        <FlowHeader
          title={title}
          step={step === 2 ? 2 : 1}
          balance={balance}
          onBack={step === 2 ? returnToStart : () => router.push("/account/services")}
        />

        <div className="flex flex-1 flex-col px-4 md:block md:px-8">
          {step === 1 && (
            <form onSubmit={handleSubmit(onReview)} noValidate className="mx-auto flex w-full max-w-2xl flex-1 flex-col space-y-8 animate-in fade-in duration-300 md:block">
              <DynamicFormFields
                fields={config.fields}
                control={control}
                watch={watch}
                setValue={setValue}
                providers={providers}
                providersLoading={usesApiSelection && providersLoading}
                billApis={billApis}
                products={products}
                category={groupSlug}
                verifiedData={verifiedData}
                setVerifiedData={setVerifiedData}
                autoVerifyRequest={autoVerifyRequest}
                recipient={recipientField ? {
                  field: recipientField,
                  beneficiaries: recipientBeneficiaries,
                  activeId: matchedBeneficiary?.id ?? null,
                  providerName: selectedProvider?.name,
                  onSelect: applyBeneficiary,
                } : undefined}
                // Services whose recipient is not a single input (insurance:
                // the plate sits inside the vehicle form) get a dropdown instead.
                afterProviderField={recipientField ? undefined : (
                  <BeneficiarySelect
                    category={groupSlug}
                    providerId={providerId}
                    providerName={selectedProvider?.name}
                    activeId={matchedBeneficiary?.id ?? null}
                    onSelect={applyBeneficiary}
                  />
                )}
              />
              {/* Phones: pinned to the bottom of the screen, like a native action bar. */}
              <div className="sticky bottom-0 z-10 -mx-4 mt-auto border-t bg-card/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
                <Button type="submit" className="w-full h-12 text-base font-semibold" size="lg">
                  Continue to Review
                </Button>
              </div>
            </form>
          )}

          {step === 2 && formValues && (
            <ReviewAndPay
              title={title}
              items={[
                ...(matchedBeneficiary ? [{ label: "Beneficiary", value: <span className="font-semibold">{beneficiaryLabel(matchedBeneficiary)}</span> }] : []),
                ...buildSummaryItems(formValues, providers, verifiedData,
                  billApis.find((api) => api.slug === formValues.billApi)?.name),
              ]}
              amount={Number(formValues.amount)}
              quote={priceQuote}
              quoteLoading={quoteLoading}
              quoteError={quoteError ? quoteError.message : null}
              cashbackPct={cashbackPct}
              balance={balance}
              gateways={gateways}
              selectedGatewayId={selectedGatewayId}
              onSelectGateway={setSelectedGatewayId}
              onEdit={returnToStart}
              onPay={() => handlePay()}
              submitting={submitting}
              paymentStatusLabel={paymentStatusLabel}
              beforePayment={beneficiaryData?.supported && !matchedBeneficiary ? (
                <div className="rounded-2xl border bg-card transition hover:border-primary/40">
                <label
                  htmlFor="save-beneficiary"
                  className="flex cursor-pointer items-center gap-3 p-4"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <BookmarkPlus className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">Save as beneficiary</span>
                    <span className="block text-xs text-muted-foreground">Pay them again in one tap next time.</span>
                  </span>
                  <Switch
                    id="save-beneficiary"
                    checked={saveBeneficiary}
                    onCheckedChange={setSaveBeneficiary}
                    disabled={submitting}
                  />
                </label>
                {saveBeneficiary && (
                  <div className="space-y-1.5 border-t px-4 pb-4 pt-3 animate-in fade-in duration-200">
                    <label htmlFor="beneficiary-nickname" className="text-xs font-medium">
                      Name this beneficiary <span className="font-normal text-muted-foreground">(optional)</span>
                    </label>
                    <Input
                      id="beneficiary-nickname"
                      value={beneficiaryNickname}
                      onChange={(e) => setBeneficiaryNickname(e.target.value)}
                      placeholder="e.g. Mum, Office meter, My line"
                      maxLength={60}
                      autoComplete="off"
                      disabled={submitting}
                      className="h-11"
                    />
                    <p className="text-[11px] text-muted-foreground">Shown in your saved list so you can find them quickly.</p>
                  </div>
                )}
                </div>
              ) : null}
            />
          )}
        </div>
      </div>

      <TransactionPinDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        title="Confirm payment"
        description="Enter your 4-digit PIN to pay from your wallet."
        onConfirm={(pin) => handlePay(pin)}
      />
    </div>
    <FlowAside balance={balance} step={step === 2 ? 2 : 1} />
    </div>
  );
}

/** Build summary items generically from form values — keeps Step 2 identical for every service. */
function buildSummaryItems(
  formValues: Record<string, any>,
  providers: any[],
  verifiedData: any,
  billApiName?: string
): any[] {
  const items: any[] = [];

  // The bill API the customer chose (Credit Check bureau)
  if (billApiName) {
    items.push({ label: "Credit Bureau", value: billApiName });
  }

  // Provider — implied by the chosen bureau when it serves only one
  const provider = providers.find((p) => p.id === formValues.providerId);
  if (provider && (!billApiName || providers.length > 1)) {
    items.push({ label: "Provider", value: provider.name });
  }

  // Customer / Identifier
  if (formValues.identifier) {
    items.push({ label: "Customer ID", value: formValues.identifier });
  }

  // Verified customer name (from meter/smartcard lookup)
  if (verifiedData?.customer_name) {
    items.push({ label: "Customer Name", value: verifiedData.customer_name });
  }

  // Meter type (electricity)
  if (formValues.meterType) {
    items.push({ label: "Meter Type", value: String(formValues.meterType).toUpperCase() });
  }

  // Verified address (electricity, cable)
  if (verifiedData?.address) {
    items.push({ label: "Address", value: verifiedData.address });
  }

  // Plan
  if (formValues.planName) {
    items.push({ label: "Plan", value: formValues.planName });
  }

  // Quantity
  if (formValues.quantity && formValues.quantity > 1) {
    items.push({ label: "Quantity", value: String(formValues.quantity) });
  }

  // Phone (when different from identifier, e.g. electricity token delivery)
  if (formValues.phone && formValues.phone !== formValues.identifier) {
    items.push({ label: "Phone", value: formValues.phone });
  }

  // Student name (education)
  if (formValues.studentName) {
    items.push({ label: "Student Name", value: formValues.studentName });
  }

  // Email (collections)
  if (formValues.email) {
    items.push({ label: "Email", value: formValues.email });
  }

  // Reference (collections)
  if (formValues.reference) {
    items.push({ label: "Reference", value: formValues.reference });
  }

  return items;
}

/** Strip formatting so "+234 803..." and "0803..." compare equal. */
function normaliseRecipient(value: unknown): string {
  const compact = String(value ?? "").replace(/\s+/g, "").toLowerCase();
  const intl = compact.match(/^\+?234(\d{10})$/);
  return intl ? `0${intl[1]}` : compact;
}

/**
 * The saved beneficiary the current form values point at: same provider and
 * the same recipient. That is the identifier when one was saved, otherwise
 * the phone (Showmax, WAEC and Spectranet are paid to a phone number).
 */
function findMatchingBeneficiary(
  beneficiaries: BillBeneficiary[] | undefined,
  providerId: unknown,
  identifier: unknown,
  phone: unknown,
): BillBeneficiary | null {
  if (!beneficiaries?.length || !providerId) return null;

  return beneficiaries.find((b) => {
    if (b.bill_provider_id !== providerId) return false;
    const savedIdentifier = b.details?.identifier;
    if (savedIdentifier !== undefined) {
      return normaliseRecipient(savedIdentifier) === normaliseRecipient(identifier);
    }
    const savedPhone = b.details?.phone;
    return savedPhone !== undefined && normaliseRecipient(savedPhone) === normaliseRecipient(phone);
  }) ?? null;
}

function beneficiaryLabel(b: BillBeneficiary): string {
  return b.display_name ? `${b.display_name} · ${b.customer}` : b.customer;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex justify-between gap-4 py-1"><span className="text-muted-foreground">{label}</span><span className="text-right text-foreground">{value}</span></div>;
}

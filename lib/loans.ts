/**
 * Gap Castle's loan products. Loans are applied for and processed on the main
 * site (https://gapcastle.com/loans/), not in this app, so every call to action
 * here links out to it.
 *
 * Copied from https://gapcastle.com/loans/ on 2026-12-02. That page states no
 * interest rate, tenor or fee for any loan, so none is shown here either:
 * never add a rate, range or approval time that the live page doesn't publish.
 */
export const LOANS_SITE = "https://gapcastle.com";
export const LOANS_URL = `${LOANS_SITE}/loans/`;
export const LOAN_CONTACT_URL = `${LOANS_SITE}/contact/`;

export type LoanProduct = {
  slug: "school-fee" | "travel" | "business";
  name: string;
  tagline: string;
  forWho: string;
  covers: string;
  paidTo: string;
  repayment: string;
  highlight: string;
  applyUrl: string;
  detailsUrl: string;
  cta: string;
};

export const LOAN_PRODUCTS: readonly LoanProduct[] = [
  {
    slug: "school-fee",
    name: "School Fee Loan",
    tagline: "Keep your child in class while you spread the cost.",
    forWho: "Parents and guardians",
    covers: "Primary and secondary school fees",
    paidTo: "Directly to the school",
    repayment: "Term by term",
    highlight: "Low rates, minimal documents",
    applyUrl: `${LOANS_SITE}/apply/school-fee-loan/`,
    detailsUrl: `${LOANS_SITE}/loans/school-fee-loan/`,
    cta: "Apply for school fees",
  },
  {
    slug: "travel",
    name: "Travel Loan",
    tagline: "Finance the whole trip, not just the ticket.",
    forWho: "Students, professionals and families",
    covers: "Tickets, visas, travel insurance and more",
    paidTo: "Your travel plan",
    repayment: "Flexible instalments",
    highlight: "The whole trip covered",
    applyUrl: `${LOANS_SITE}/apply/travel-loan/`,
    detailsUrl: `${LOANS_SITE}/loans/travel-loan/`,
    cta: "Plan my trip",
  },
  {
    slug: "business",
    name: "Business & SME Loan",
    tagline: "Stock up, buy equipment and keep the business moving.",
    forWho: "Traders, artisans and SMEs",
    covers: "Stock, equipment and working capital",
    paidTo: "Your business",
    repayment: "Agreed with your loan officer",
    highlight: "Up to ₦3,000,000 direct",
    applyUrl: `${LOANS_SITE}/apply/business-loan/`,
    detailsUrl: `${LOANS_SITE}/loans/business-loan/`,
    cta: "Grow my business",
  },
];

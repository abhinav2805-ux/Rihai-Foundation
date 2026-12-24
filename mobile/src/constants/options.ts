/** Reference lists (not user data). */

export const FEATURES = [
  {
    icon: "file-text",
    title: "Seek legal assistance",
    description: "Submit your concerns and request support.",
  },
  {
    icon: "users",
    title: "Connect with advocates",
    description: "Connect with verified legal professionals.",
  },
  {
    icon: "git-commit",
    title: "Track your case",
    description: "Stay informed about your case progress.",
  },
] as const;

export const CASE_STATUS_LABELS = {
  submitted: "Submitted",
  under_review: "Under review",
  advocate_appointed: "Advocate appointed",
  closed: "Closed",
} as const;

export const RELATIONSHIPS = [
  { value: "Parent", label: "Parent (Mother / Father)" },
  { value: "Spouse", label: "Spouse (Wife / Husband)" },
  { value: "Child", label: "Child (Son / Daughter)" },
  { value: "Sibling", label: "Sibling (Brother / Sister)" },
  { value: "Legal Advocate / Representative", label: "Legal Advocate / Representative" },
  { value: "Friend / Acquaintance", label: "Friend / Acquaintance" },
  { value: "Other", label: "Other" },
];

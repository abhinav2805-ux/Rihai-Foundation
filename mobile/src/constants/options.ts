/** Reference lists (not user data). */

export const FEATURES = [
  {
    icon: "file-text",
    title: "Seek legal assistance",
    description: "Submit your concerns and request support.",
  },
  {
    icon: "users",
    title: "Arrange a discussion",
    description: "The foundation can arrange a discussion with an advocate.",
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
  advocate_appointed: "In progress",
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

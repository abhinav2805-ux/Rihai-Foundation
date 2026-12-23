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

export const STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export const RELATIONSHIPS = [
  { value: "Parent", label: "Parent (Mother / Father)" },
  { value: "Spouse", label: "Spouse (Wife / Husband)" },
  { value: "Child", label: "Child (Son / Daughter)" },
  { value: "Sibling", label: "Sibling (Brother / Sister)" },
  { value: "Legal Advocate / Representative", label: "Legal Advocate / Representative" },
  { value: "Friend / Acquaintance", label: "Friend / Acquaintance" },
  { value: "Other", label: "Other" },
];

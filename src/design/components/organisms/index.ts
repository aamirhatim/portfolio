export { ProjectHighlightList } from "./ProjectHighlightList";
export type {
  ProjectHighlightEntry,
  ProjectHighlightListProps,
} from "./ProjectHighlightList";

export { ExperienceDossier } from "./ExperienceDossier";
export type { ExperienceDossierProps } from "./ExperienceDossier";

export { ContactForm } from "./ContactForm";
export type { ContactFormProps, ContactSubmitStatus } from "./ContactForm";
export {
  CONTACT_LIMITS,
  countMessageUrls,
  submitContactRequest,
  validateContactField,
  validateContactForm,
} from "./contactValidation";
export type {
  ContactFieldErrors,
  ContactFieldValues,
  ContactSubmissionPayload,
  ContactSubmitResult,
} from "./contactValidation";

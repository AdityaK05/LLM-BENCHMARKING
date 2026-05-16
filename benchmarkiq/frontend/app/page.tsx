// frontend/app/page.tsx
import { redirect } from "next/navigation";

/**
 * Root page — immediately redirects to the dashboard.
 * The landing page will be added in a later module.
 */
export default function HomePage() {
  redirect("/dashboard");
}

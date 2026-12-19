import { useEffect, useRef, useState } from "react";
import { getAuth, onAuthStateChanged, User } from "firebase/auth";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { Divider, PaperSheet, Skeleton } from "../../design/components";
import {
  checkIsAdmin,
  loginAdmin,
  loginWithGoogleAdmin,
  logoutAdmin,
} from "../../lib/adminLib";
import { AdminLoginForm } from "../molecules/admin/AdminLoginForm";
import { AdminDashboard } from "../organisms/AdminDashboard";
import { AdminLayout } from "../templates/AdminLayout";

/**
 * Hidden direct-URL Admin Portal route (`/admin`).
 * Enforces Firebase Authentication and `admins/{uid}` allowlist verification with
 * stale-request guards so rapid auth changes cannot overwrite session state.
 */
export function AdminPage() {
  const firebaseApp = useFirebaseAppContext();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState("");
  const authCheckSeqRef = useRef(0);

  useEffect(() => {
    document.title = "Aamir Husain | Admin";

    // Defense-in-depth: discourage search indexing of the hidden admin route
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const auth = getAuth(firebaseApp);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const checkId = ++authCheckSeqRef.current;

      if (!currentUser) {
        if (active && checkId === authCheckSeqRef.current) {
          setUser(null);
          setCheckingAdmin(false);
          setLoading(false);
        }
        return;
      }

      setCheckingAdmin(true);
      const status = await checkIsAdmin(firebaseApp, currentUser.uid);

      // Ignore stale resolutions from superseded auth state transitions
      if (!active || checkId !== authCheckSeqRef.current) return;

      if (status === "admin") {
        setUser(currentUser);
      } else if (status === "denied") {
        try {
          await logoutAdmin(firebaseApp);
        } catch (err) {
          console.error("Failed to sign out unauthorized user:", err);
        }
        if (active && checkId === authCheckSeqRef.current) {
          setError("Access Denied: You are not an authorized admin.");
          setUser(null);
        }
      } else {
        // Keep session intact on transient network errors instead of falsely revoking access
        setError("Unable to verify admin privileges right now. Please check your connection and reload.");
        setUser(null);
      }

      if (active && checkId === authCheckSeqRef.current) {
        setCheckingAdmin(false);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [firebaseApp]);

  const handleEmailLogin = async (email: string, password: string) => {
    setError("");
    setSubmitting(true);
    try {
      const result = await loginAdmin(firebaseApp, email, password);
      if (!result.ok) {
        setError(result.error ?? "Invalid credentials. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setGoogleSubmitting(true);
    try {
      const result = await loginWithGoogleAdmin(firebaseApp);
      if (!result.ok) {
        setError(result.error ?? "Google login failed. Please try again.");
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setError("");
    try {
      await logoutAdmin(firebaseApp);
    } catch (err) {
      console.error("Failed to sign out:", err);
      setError("Failed to sign out. Please try again.");
    }
  };

  if (loading || checkingAdmin) {
    return (
      <AdminLayout>
        <PaperSheet aria-busy={true} padding="editorial">
          <div role="status" aria-label="Checking admin session" className="flex flex-col gap-5">
            <Skeleton className="w-48! h-8!" />
            <Divider variant="hairline" />
            <Skeleton className="w-full! h-9!" />
            <div className="flex flex-col gap-3 pt-2">
              <Skeleton variant="block" className="h-14!" />
              <Skeleton variant="block" className="h-14!" />
              <Skeleton variant="block" className="h-14!" />
            </div>
          </div>
        </PaperSheet>
      </AdminLayout>
    );
  }

  if (user) {
    return (
      <AdminLayout userEmail={user.email} onSignOut={handleSignOut}>
        <AdminDashboard />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <AdminLoginForm
        error={error}
        submitting={submitting}
        googleSubmitting={googleSubmitting}
        onEmailLogin={handleEmailLogin}
        onGoogleLogin={handleGoogleLogin}
      />
    </AdminLayout>
  );
}

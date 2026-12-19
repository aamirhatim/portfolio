import { useEffect, useState } from "react";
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
 * Enforces Firebase Authentication and `admins/{uid}` allowlist verification.
 */
export function AdminPage() {
  const firebaseApp = useFirebaseAppContext();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Aamir Husain | Admin";
  }, []);

  useEffect(() => {
    const auth = getAuth(firebaseApp);
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setCheckingAdmin(true);
        const isAdmin = await checkIsAdmin(firebaseApp, currentUser.uid);
        if (isAdmin) {
          setUser(currentUser);
        } else {
          await logoutAdmin(firebaseApp);
          setError("Access Denied: You are not an authorized admin.");
          setUser(null);
        }
        setCheckingAdmin(false);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [firebaseApp]);

  const handleEmailLogin = async (email: string, password: string) => {
    setError("");
    setSubmitting(true);
    try {
      const success = await loginAdmin(firebaseApp, email, password);
      if (!success) {
        setError("Invalid credentials. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setGoogleSubmitting(true);
    try {
      const success = await loginWithGoogleAdmin(firebaseApp);
      if (!success) {
        setError("Google login failed. Please try again.");
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setError("");
    await logoutAdmin(firebaseApp);
  };

  if (loading || checkingAdmin) {
    return (
      <AdminLayout>
        <PaperSheet aria-busy={true} padding="editorial">
          <div className="flex flex-col gap-5">
            <Skeleton className="!w-48 !h-8" />
            <Divider variant="hairline" />
            <Skeleton className="!w-full !h-9" />
            <div className="flex flex-col gap-3 pt-2">
              <Skeleton variant="block" className="!h-14" />
              <Skeleton variant="block" className="!h-14" />
              <Skeleton variant="block" className="!h-14" />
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

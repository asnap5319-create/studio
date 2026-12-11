
'use client';

import { useState, useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useUser } from '@/firebase';

/**
 * An invisible component that listens for globally emitted 'permission-error' events.
 * Updated to handle guest access and post queries silently.
 */
export function FirebaseErrorListener() {
  const [error, setError] = useState<FirestorePermissionError | null>(null);
  const { user } = useUser();

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      // 1. Silent warnings for guest mode (unauthenticated users)
      if (!user) {
        console.warn("Silent Permission Error (Guest Mode):", error.message);
        return;
      }
      
      // 2. Suppress permission errors for 'posts' paths as they are public
      // This prevents the entire UI from crashing if a post query fails initially
      if (error.message.toLowerCase().includes('posts')) {
         console.warn("Recoverable post permission error:", error.message);
         return;
      }

      // 3. For critical data (chats, admin stats), we show the error
      setError(error);
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [user]);

  if (error) {
    throw error;
  }

  return null;
}

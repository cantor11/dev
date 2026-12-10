import { useRef, useState } from 'react';
import { PRIVACY_POLICY_VERSION } from '@/data/privacyPolicy';

export function useContactAuthorization() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showError, setShowError] = useState(false);

  return {
    inputRef,
    showError,
    clearError: () => setShowError(false),
    validate: () => {
      if (inputRef.current?.checked) return PRIVACY_POLICY_VERSION;
      setShowError(true);
      return null;
    },
  };
}

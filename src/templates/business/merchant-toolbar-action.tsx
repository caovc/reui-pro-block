import { createContext, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ActionHost = createContext<HTMLElement | null>(null);
const RegisterActionHost = createContext<((node: HTMLDivElement | null) => void) | null>(null);

export function MerchantToolbarProvider({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  return (
    <RegisterActionHost.Provider value={setHost}>
      <ActionHost.Provider value={host}>{children}</ActionHost.Provider>
    </RegisterActionHost.Provider>
  );
}

export function MerchantToolbarSlot() {
  const register = useContext(RegisterActionHost);
  return <div className="flex items-center gap-2 empty:hidden" ref={register} />;
}

export function MerchantToolbarAction({ children }: { children: ReactNode }) {
  const host = useContext(ActionHost);
  return host ? createPortal(children, host) : null;
}

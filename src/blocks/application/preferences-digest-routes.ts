import { useEffect, useState } from "react";
import {
  restoreRoutes,
  saveRoutes,
  type RouteScope,
  type RouteValues,
} from "./preferences-digest-model";

export function useRoutes(scope: RouteScope, initial: RouteValues) {
  const [values, setValues] = useState(() => restoreRoutes(scope, initial));
  useEffect(() => {
    saveRoutes(scope, values);
  }, [scope, values]);
  const change = (name: string, checked: boolean) =>
    setValues((current) => ({ ...current, [name]: checked }));
  return { values, change };
}

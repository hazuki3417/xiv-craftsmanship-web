import { useContext } from "react";
import { MaterialManagerContext } from "@/providers/MaterialManagerContext";

export const useMaterialManager = () => {
  const context = useContext(MaterialManagerContext);
  if (context === undefined) {
    throw new Error("useMaterialManager must be used within a MaterialManagerProvider");
  }
  return context;
};

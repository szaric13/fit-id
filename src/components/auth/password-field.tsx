"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/forms/form-field";

export function PasswordField(
  props: Omit<React.ComponentProps<typeof FormField>, "type">,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <FormField
        {...props}
        type={visible ? "text" : "password"}
        className="pr-20"
      />
      <Button
        type="button"
        variant="ghost"
        aria-label={`${visible ? "Hide" : "Show"} ${props.label.toLowerCase()}`}
        onClick={() => setVisible((current) => !current)}
        className="absolute top-[1.375rem] right-1 h-12 px-3 hover:bg-transparent hover:underline"
      >
        {visible ? "Hide" : "Show"}
      </Button>
    </div>
  );
}

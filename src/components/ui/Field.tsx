import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/format";

interface FieldProps {
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, required, className, children }: FieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="label">
          {label}
          {required ? <span className="ml-0.5 text-chili">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-[12.5px] font-medium text-chili">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, invalid, ...props }, ref) {
  return <input ref={ref} className={cn("input", invalid && "input-error", className)} {...props} />;
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid, ...props },
  ref,
) {
  return <textarea ref={ref} className={cn("textarea", invalid && "input-error", className)} {...props} />;
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ className, invalid, ...props }, ref) {
  return <select ref={ref} className={cn("select", invalid && "input-error", className)} {...props} />;
});

/** Convenience labelled input used in compact forms. */
interface TextFieldProps extends InputProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  containerClassName?: string;
}

export function TextField({ label, error, hint, containerClassName, id, required, className, ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={containerClassName}>
      <Input id={inputId} invalid={Boolean(error)} required={required} className={className} {...props} />
    </Field>
  );
}

interface TextAreaFieldProps extends TextareaProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  containerClassName?: string;
}

export function TextAreaField({
  label,
  error,
  hint,
  containerClassName,
  id,
  required,
  className,
  ...props
}: TextAreaFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={containerClassName}>
      <Textarea id={inputId} invalid={Boolean(error)} required={required} className={className} {...props} />
    </Field>
  );
}

interface SelectFieldProps extends SelectProps {
  label: ReactNode;
  error?: string;
  hint?: ReactNode;
  containerClassName?: string;
  children: ReactNode;
}

export function SelectField({
  label,
  error,
  hint,
  containerClassName,
  id,
  required,
  className,
  children,
  ...props
}: SelectFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field label={label} htmlFor={inputId} error={error} hint={hint} required={required} className={containerClassName}>
      <Select id={inputId} invalid={Boolean(error)} required={required} className={className} {...props}>
        {children}
      </Select>
    </Field>
  );
}

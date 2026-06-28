"use client";

import type { XaiLayer, XaiMethod, XaiTargetClass } from "@/lib/backend";

export function XaiMethodSelector({
  method,
  layer,
  targetClass,
  onMethodChange,
  onLayerChange,
  onTargetClassChange,
}: {
  method: XaiMethod;
  layer: XaiLayer;
  targetClass: XaiTargetClass;
  onMethodChange: (value: XaiMethod) => void;
  onLayerChange: (value: XaiLayer) => void;
  onTargetClassChange: (value: XaiTargetClass) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <Select
        label="Method"
        value={method}
        options={[
          ["gradcam", "Grad-CAM"],
          ["gradcamplusplus", "Grad-CAM++"],
          ["eigencam", "EigenCAM"],
        ]}
        onChange={(value) => onMethodChange(value as XaiMethod)}
      />
      <Select
        label="Layer"
        value={layer}
        options={[
          ["last_stage", "Last stage"],
          ["second_last_stage", "Second last stage"],
        ]}
        onChange={(value) => onLayerChange(value as XaiLayer)}
      />
      <Select
        label="Target class"
        value={targetClass}
        options={[
          ["predicted", "Predicted"],
          ["Mild", "Mild"],
          ["Moderate", "Moderate"],
          ["Severe", "Severe"],
          ["Very Severe", "Very Severe"],
        ]}
        onChange={(value) => onTargetClassChange(value as XaiTargetClass)}
      />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-xs">
      <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-800 dark:bg-slate-950"
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText}
          </option>
        ))}
      </select>
    </label>
  );
}

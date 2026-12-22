// Vehicle number box with a grey "watermark" example (KA-19-AB-1234).
// The part not typed yet stays visible in grey, so people see what comes next:
//   typed "KA-19-"  →  KA-19-[AB-1234 in grey]
// Formats as they type (hyphens added automatically) and keeps the cursor in place.
import { formatVehicleNumberInput } from '../../utils/helpers'
import { VEHICLE_EXAMPLE, vehicleWatermark } from '../../utils/customerValidation'

export default function VehicleNumberInput({ id, value, onChange, onBlur, invalid, describedBy, autoFocus }) {
  function handleChange(e) {
    const input = e.currentTarget
    const { value: next, cursor } = formatVehicleNumberInput(input.value, input.selectionStart ?? input.value.length)
    onChange(next)
    requestAnimationFrame(() => {
      if (document.activeElement === input) input.setSelectionRange(cursor, cursor)
    })
  }

  const ghost = vehicleWatermark(value)
  const text = 'font-mono text-sm tracking-wider uppercase'

  return (
    <div className="relative rounded-xl bg-white">
      {/* The watermark: typed text (invisible) + the rest of the example (grey), lined up with the input.
          15px = the input's 1px border + 14px padding, so the letters line up exactly. */}
      {value && ghost && (
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 flex items-center overflow-hidden pl-[15px] whitespace-pre ${text}`}>
          <span className="invisible">{value}</span>
          <span className="text-slate-300">{ghost}</span>
        </div>
      )}
      <input
        id={id}
        className={`input relative bg-transparent ${text} ${invalid ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15' : ''}`}
        maxLength={15}
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        placeholder={VEHICLE_EXAMPLE}
        value={value}
        onChange={handleChange}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoFocus={autoFocus}
      />
    </div>
  )
}

import { TextField } from './ui'

/** A new password, typed twice. The form around it can only be sent once both are the same. */
export function NewPasswordFields({
  password,
  repeated,
  onPasswordChange,
  onRepeatedChange,
}: {
  password: string
  repeated: string
  onPasswordChange: (value: string) => void
  onRepeatedChange: (value: string) => void
}) {
  // Not while the second one is still being typed.
  const different = repeated.length >= password.length && repeated !== password
  return (
    <>
      <TextField
        id="new-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        minLength={8}
        hint="At least 8 characters"
        required
      />
      <div className="flex flex-col gap-1.5">
        <TextField
          id="repeated-password"
          label="New password again"
          type="password"
          autoComplete="new-password"
          value={repeated}
          onChange={(event) => onRepeatedChange(event.target.value)}
          required
        />
        {different && (
          <p role="alert" className="text-[13px] text-danger-ink">
            The two passwords are not the same.
          </p>
        )}
      </div>
    </>
  )
}

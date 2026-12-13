'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { SignupProfile } from '@newstart/shared';
import { Button, Input, Select } from '@newstart/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { GoogleButton } from '../../shared/auth/google-button';
import { BackControl, Coach, Progress } from '../../shared/flow';
import fr from '../../shared/i18n/fr.json';
import { ChoiceChips, type Choice } from '../../shared/choice-chips';
import { isMuted, playPick, setMuted } from '../../shared/sound/sound';
import { GOAL_CHOICES, INTEREST_CHOICES } from './choices';
import { PhoneField } from './phone-field';
import { savePendingSignup } from './pending-signup';
import { requestCode } from './request-code';
import { SignupFormSchema, type SignupFormInput, type SignupFormValues } from './signup-schema';

const t = fr.signup;
type TextField = 'firstName' | 'email';
type Consent = 'acceptTerms' | 'smsOptIn' | 'voiceConsent';

const TEXT_FIELDS: { name: TextField; type: string; autoComplete: string; hint?: string }[] = [
  { name: 'firstName', type: 'text', autoComplete: 'given-name' },
  { name: 'email', type: 'email', autoComplete: 'email', hint: t.emailHint },
];
const THIS_YEAR = new Date().getFullYear();
// De 13 à 100 ans : la liste remplace la saisie libre.
const BIRTH_YEARS = Array.from({ length: 88 }, (_, i) => THIS_YEAR - 13 - i);
const LEGAL_LINKS = [
  { href: '/terms', label: t.termsLink },
  { href: '/privacy', label: t.privacyLink },
];
const CONSENTS: Consent[] = ['acceptTerms', 'smsOptIn', 'voiceConsent'];
const STEPS = ['identity', 'goals', 'interests', 'consent'] as const;
// Les champs à vérifier avant de passer à l'étape suivante.
const STEP_FIELDS: (keyof SignupFormInput)[][] = [
  ['firstName', 'phone', 'birthYear', 'email'],
  ['goals'],
  [],
  [],
];
function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <p id={id} role="alert" className="text-[13px] text-danger">
      {children}
    </p>
  ) : null;
}

export function SignupForm() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [reply, setReply] = useState<string>();
  const [picks, setPicks] = useState(0);
  const [muted, setMutedState] = useState(false);
  // Lu après le montage : le stockage du navigateur n'existe pas au rendu serveur.
  useEffect(() => setMutedState(isMuted()), []);
  const toggleSound = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  const react = ({ label, english }: Choice) => {
    playPick(english ?? label);
    setReply(t.reactions[picks % t.reactions.length]?.replace('{x}', label));
    setPicks(picks + 1);
  };
  const goTo = (to: number) => {
    setReply(undefined);
    setStep(to);
  };
  const {
    register,
    control,
    handleSubmit,
    trigger,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormInput, unknown, SignupFormValues>({
    resolver: zodResolver(SignupFormSchema),
    defaultValues: { phone: '', goals: [], interests: [], smsOptIn: false, voiceConsent: false },
  });

  async function onSubmit(values: SignupFormValues) {
    setFailed(false);
    try {
      await requestCode(values);
      savePendingSignup(values);
      router.push('/signup/code');
    } catch {
      setFailed(true);
    }
  }

  const renderTextField = ({ name, type, autoComplete, hint }: (typeof TEXT_FIELDS)[number]) => (
    <div key={name} className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[15px] font-semibold">
        {t[name]}
      </label>
      <Input
        id={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={`${name}-note`}
        {...register(name)}
      />
      {hint && !errors[name] && <p className="text-[13px] text-text-muted">{hint}</p>}
      <FieldError id={`${name}-note`}>{errors[name] && t.errors[name]}</FieldError>
    </div>
  );

  const last = step === STEPS.length - 1;
  const next = async () => {
    if (await trigger(STEP_FIELDS[step] ?? [])) goTo(step + 1);
  };
  // Les étapes restent montées (juste cachées) : le numéro et le reste ne se perdent jamais en revenant.
  const pane = (i: number) => ({ hidden: step !== i, className: 'flex flex-col gap-5' });

  return (
    <>
      <div className="flex items-center gap-4">
        {step === 0 ? <BackControl href="/" /> : <BackControl onClick={() => goTo(step - 1)} />}
        <Progress
          label={t.stepLabel
            .replace('{n}', String(step + 1))
            .replace('{total}', String(STEPS.length))}
          percent={(step + 1) * 15}
        />
        {(step === 1 || step === 2) && (
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? t.soundOn : t.soundOff}
            className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-accent-text"
          >
            {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </button>
        )}
      </div>
      <Coach title={t.titles[STEPS[step] ?? 'identity']} reply={reply} />
      {step === 1 || step === 2 ? (
        <p className="text-[15px] text-text-muted">
          {step === 1 ? t.subtitles.goals : t.subtitles.interests}
        </p>
      ) : null}
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-1 flex-col gap-5">
        <div {...pane(0)}>
          {TEXT_FIELDS.slice(0, 1).map(renderTextField)}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="phone" className="text-[15px] font-semibold">
              {t.phone}
            </label>
            <Controller
              control={control}
              name="phone"
              render={({ field }) => (
                <PhoneField
                  id="phone"
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={!!errors.phone}
                  describedBy="phone-note"
                />
              )}
            />
            {!errors.phone && <p className="text-[13px] text-text-muted">{t.phoneHint}</p>}
            <FieldError id="phone-note">{errors.phone && t.errors.phone}</FieldError>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="birthYear" className="text-[15px] font-semibold">
              {t.birthYear}
            </label>
            <Select
              id="birthYear"
              autoComplete="bday-year"
              defaultValue=""
              aria-invalid={errors.birthYear ? true : undefined}
              aria-describedby="birthYear-note"
              {...register('birthYear')}
            >
              <option value="" disabled>
                {t.birthYearPlaceholder}
              </option>
              {BIRTH_YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
            <FieldError id="birthYear-note">{errors.birthYear && t.errors.birthYear}</FieldError>
          </div>

          {TEXT_FIELDS.slice(1).map(renderTextField)}
        </div>

        <div {...pane(1)}>
          <Controller
            control={control}
            name="goals"
            render={({ field }) => (
              <ChoiceChips
                legend={t.goalsLabel}
                choices={GOAL_CHOICES}
                value={field.value}
                max={4}
                layout="tiles"
                onPick={react}
                onChange={(next) => {
                  field.onChange(next);
                  if (next[0]) setValue('goal', next[0] as SignupFormInput['goal']);
                }}
              />
            )}
          />
          <FieldError id="goal-note">{errors.goals && t.errors.goal}</FieldError>
        </div>

        <div {...pane(2)}>
          <Controller
            control={control}
            name="interests"
            render={({ field }) => (
              <ChoiceChips
                legend={t.interestsLabel}
                choices={INTEREST_CHOICES}
                value={field.value ?? []}
                max={8}
                layout="tiles"
                onPick={react}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        <div {...pane(3)}>
          <div className="flex flex-col gap-1">
            {CONSENTS.map((name) => (
              <label key={name} className="flex min-h-11 items-start gap-3 py-2 text-[14px]">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 accent-accent"
                  {...register(name)}
                />
                <span>{t[name]}</span>
              </label>
            ))}
            <FieldError id="terms-note">{errors.acceptTerms && t.errors.acceptTerms}</FieldError>
            <p className="flex flex-wrap gap-x-4 text-[14px]">
              {LEGAL_LINKS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 items-center font-semibold text-accent-text underline focus-visible:outline-2 focus-visible:outline-accent-text"
                >
                  {label}
                </Link>
              ))}
            </p>
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-3 lg:mt-2">
          <FieldError id="server-note">{failed && t.errors.server}</FieldError>
          {last ? (
            <>
              <Button type="submit" size="lg" disabled={isSubmitting}>
                {isSubmitting ? t.sending : t.submit}
              </Button>
              <GoogleButton
                redirectTo="/onboarding/level"
                getProfile={() => {
                  const form = SignupFormSchema.safeParse(getValues());
                  // Google fournit l'e-mail : le profil partagé (strict) ne le prend pas.
                  const rest = Object.entries(form.success ? form.data : {}).filter(
                    ([key]) => key !== 'email',
                  );
                  const profile = form.success
                    ? SignupProfile.safeParse(Object.fromEntries(rest))
                    : null;
                  return profile?.success ? profile.data : null;
                }}
                onError={setGoogleError}
              />
              <FieldError id="google-note">{googleError}</FieldError>
            </>
          ) : (
            <>
              <Button type="button" size="lg" onClick={() => void next()}>
                {t.next}
              </Button>
              {step === 2 && (
                <Button type="button" variant="ghost" size="lg" onClick={() => goTo(3)}>
                  {t.skip}
                </Button>
              )}
            </>
          )}
        </div>
      </form>
    </>
  );
}

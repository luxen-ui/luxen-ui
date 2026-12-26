<script setup>
import { computed, nextTick, ref, useTemplateRef } from 'vue';

const email = ref('');
const password = ref('');
const passwordInput = useTemplateRef('passwordInput');
const refused = ref(false);

// The browser finds the error, the form field shows it: this says how to fix it.
const emailError = computed(() => {
  const value = email.value.trim();
  if (!value) return 'Enter the email address you signed up with.';
  if (!value.includes('@')) return 'Add “@” and what follows, like @gmail.com.';
  if (value.endsWith('@')) return 'Add what comes after “@”, like gmail.com.';
  return 'Use one “@”, text on both sides, no spaces.';
});

// Runs once the browser has accepted both fields.
async function signIn() {
  refused.value = false;
  // Stands for the answer of a server.
  if (password.value === 'wrong') {
    password.value = '';
    // Removed, then added again: a second refusal is announced too.
    await nextTick();
    refused.value = true;
    passwordInput.value.focus();
    return;
  }
  const { toast } = await import('luxen-ui/toast');
  toast({ variant: 'success', text: `Signed in as ${email.value}.` });
}
</script>

<template>
  <div class="@container h-full overflow-y-auto bg-fill-neutral-soft leading-normal text-primary">
    <div class="grid min-h-full place-items-center p-4 @3xl:p-8">
      <div class="flex w-full max-w-sm flex-col gap-6 @3xl:max-w-3xl">
        <div
          class="grid overflow-hidden rounded-xl border border-divider bg-surface shadow-sm @3xl:grid-cols-2"
        >
          <form
            class="flex flex-col gap-6 p-6 @3xl:p-8"
            @submit.prevent="signIn"
          >
            <div class="flex flex-col gap-1 text-center">
              <!-- On a narrow screen, where the photo and its brand are hidden. -->
              <p class="mb-3 flex items-center justify-center gap-2 font-semibold @3xl:hidden">
                <l-icon
                  name="kubai-line:volcano"
                  class="text-2xl"
                ></l-icon>
                Luxen Travel
              </p>
              <h1 class="text-2xl font-bold">Welcome back</h1>
              <p class="text-secondary">Sign in to your Luxen Travel account</p>
            </div>

            <p class="text-sm text-secondary">Fields marked * are required.</p>

            <l-form-field>
              <label>Email</label>
              <!-- `lazy`: the message changes once the field is left, not under the
                   fingers, where a screen reader would read it at each change. -->
              <input
                v-model.lazy="email"
                type="email"
                name="email"
                class="l-input w-full"
                placeholder="you@example.com"
                autocomplete="username webauthn"
                required
              />
              <p class="l-error">{{ emailError }}</p>
            </l-form-field>

            <!-- The link shows beside the label, or below it when there is no room,
                 but comes after the field: Tab goes from the email straight to the
                 password. -->
            <l-form-field
              class="flex flex-wrap justify-between gap-x-4"
              :invalid.prop="refused"
            >
              <label class="-order-2">Password</label>
              <l-input-group
                class="w-full"
                password-toggle
              >
                <input
                  ref="passwordInput"
                  v-model="password"
                  type="password"
                  name="password"
                  autocomplete="current-password"
                  required
                  :aria-describedby="refused ? 'sign-in-refused' : undefined"
                />
              </l-input-group>
              <a
                href="#"
                class="-order-1 text-sm underline-offset-4 hover:underline"
                @click.prevent
              >
                Forgot your password?
              </a>
              <p class="w-full l-error">Enter your Luxen Travel password.</p>
            </l-form-field>

            <!-- Does not say which of the two is wrong: that would tell a stranger
                 that the account exists. -->
            <l-alert
              v-if="refused"
              id="sign-in-refused"
              variant="danger"
              role="alert"
            >
              This email and password don’t match an account. Check both, or reset your password.
            </l-alert>

            <button
              class="l-button w-full"
              data-variant="primary"
            >
              Sign in
            </button>

            <l-divider class="[--spacing:0px]">or</l-divider>

            <!-- Google and Apple set the label, and the colors of their logo:
                 Google's own, Apple's black or white. -->
            <div class="flex flex-col gap-3">
              <button
                type="button"
                class="l-button w-full [--text-color:black] dark:[--text-color:white]"
              >
                <l-icon name="logos:google-icon"></l-icon>
                Continue with Google
              </button>
              <button
                type="button"
                class="l-button w-full [--text-color:black] dark:[--text-color:white]"
              >
                <l-icon name="simple-icons:apple"></l-icon>
                Continue with Apple
              </button>
            </div>

            <p class="text-center text-sm text-secondary">
              Don’t have an account?
              <a
                href="#"
                class="inline-block text-primary underline underline-offset-4"
                @click.prevent
              >
                Sign up
              </a>
            </p>
          </form>

          <!-- Says who the company is. The photo stays as it is in dark mode. -->
          <div
            class="relative hidden flex-col justify-between bg-[#17323b] p-8 text-white @3xl:flex"
          >
            <img
              src="/images/volcanoes/fuji-lake.webp"
              alt=""
              width="800"
              height="1280"
              loading="lazy"
              class="absolute inset-0 size-full object-cover"
            />
            <!-- Darkens the photo behind the text. -->
            <div
              class="absolute inset-0 bg-linear-to-b from-[#0b1a20]/70 via-transparent via-40% to-[#0b1a20]/90"
            ></div>
            <p class="relative flex items-center gap-2 font-semibold">
              <l-icon
                name="kubai-line:volcano"
                class="text-2xl"
              ></l-icon>
              Luxen Travel
            </p>
            <div class="relative flex flex-col gap-3">
              <p class="text-3xl/tight font-semibold tracking-tight text-balance">
                We take small groups up the world’s great volcanoes.
              </p>
              <p>A local guide leads every climb.</p>
            </div>
          </div>
        </div>

        <p class="text-center text-sm text-balance text-secondary">
          By continuing, you agree to our
          <a
            href="#"
            class="inline-block underline underline-offset-4"
            @click.prevent
          >
            Terms of Service
          </a>
          and
          <a
            href="#"
            class="inline-block underline underline-offset-4"
            @click.prevent
          >
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  </div>
</template>

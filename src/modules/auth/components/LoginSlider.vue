<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { AppBadge } from '@/shared/components'
// Animated illustrations, plus still frames for prefers-reduced-motion
import birthdayImg from '@/assets/login/birthday.svg'
import financeImg from '@/assets/login/finance.svg'
import charityImg from '@/assets/login/charity.svg'
import gamesImg from '@/assets/login/games.svg'
import birthdayStill from '@/assets/login/birthday-static.svg'
import financeStill from '@/assets/login/finance-static.svg'
import charityStill from '@/assets/login/charity-static.svg'
import gamesStill from '@/assets/login/games-static.svg'

interface Slide {
  key: string
  image: string
  still: string
  tag: string
  title: string
  caption: string
}

const slides: Slide[] = [
  {
    key: 'birthday',
    tag: 'Birthdays',
    image: birthdayImg,
    still: birthdayStill,
    title: 'Make every birthday unforgettable',
    caption: 'Get timely reminders, pool gifts and send wishes your colleagues will love.',
  },
  {
    key: 'finance',
    tag: 'Finance',
    image: financeImg,
    still: financeStill,
    title: 'Every contribution, crystal clear',
    caption: 'Track funds, requests and approvals in one place, always up to date.',
  },
  {
    key: 'charity',
    tag: 'Charity',
    image: charityImg,
    still: charityStill,
    title: 'Small acts, big impact',
    caption: 'Rally the team behind causes that matter and see the good we do together.',
  },
  {
    key: 'games',
    tag: 'Games',
    image: gamesImg,
    still: gamesStill,
    title: 'Play hard, connect harder',
    caption: 'Join tournaments, team games and events that keep the energy high.',
  },
]

// Long enough to read the caption and watch the illustration's animation loop
const INTERVAL_MS = 10000

const activeIndex = ref(0)
const reducedMotion = ref(false)
const isPaused = ref(false)
const activeSlide = computed(() => slides[activeIndex.value]!)
let timer: ReturnType<typeof setInterval> | undefined

const goTo = (index: number) => {
  activeIndex.value = (index + slides.length) % slides.length
}

const next = () => {
  if (!isPaused.value) goTo(activeIndex.value + 1)
}

onMounted(() => {
  reducedMotion.value = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!reducedMotion.value) timer = setInterval(next, INTERVAL_MS)
})

onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section
    class="login-slider relative h-full flex-col overflow-hidden rounded-shr-24 bg-linear-to-br from-brand-secondary-light via-brand-primary-light to-brand-primary-light"
    aria-roledescription="carousel"
    aria-label="Shraddha highlights"
    @mouseenter="isPaused = true"
    @mouseleave="isPaused = false"
    @focusin="isPaused = true"
    @focusout="isPaused = false"
  >
    <!-- Ambient brand glows -->
    <div
      class="pointer-events-none absolute -top-24 -left-24 size-96 rounded-shr-pill bg-brand-secondary/40 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute -right-24 -bottom-32 size-112 rounded-shr-pill bg-brand-primary/25 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-shr-pill bg-neutral-surface/80 blur-3xl"
    ></div>

    <Transition name="login-slide" mode="out-in">
      <div
        :key="activeSlide.key"
        class="relative z-10 flex flex-1 flex-col p-shr-4xl"
        role="group"
        aria-roledescription="slide"
        :aria-label="`${activeIndex + 1} of ${slides.length}: ${activeSlide.title}`"
      >
        <div>
          <AppBadge
            :value="activeSlide.tag"
            tone="brand"
            class="login-slider__item shadow-shr-subtle"
          />
        </div>

        <div class="flex flex-1 items-center justify-center">
          <div class="login-slider__item login-slider__item--pop" style="--item-order: 1">
            <img
              :src="reducedMotion ? activeSlide.still : activeSlide.image"
              alt=""
              class="login-slider__float size-72 object-contain xl:size-80"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </Transition>

    <!-- Caption card -->
    <div class="relative z-10 px-shr-4xl pb-shr-4xl">
      <!-- Colour behind the glass so the frost has something to refract -->
      <div
        class="pointer-events-none absolute inset-x-shr-4xl bottom-shr-4xl top-0"
        aria-hidden="true"
      >
        <div
          class="login-slider__orb absolute -top-shr-lg left-shr-4xl size-32 rounded-shr-pill bg-brand-secondary blur-2xl"
        ></div>
        <div
          class="login-slider__orb login-slider__orb--alt absolute right-shr-4xl -bottom-shr-lg size-28 rounded-shr-pill bg-brand-primary/80 blur-2xl"
        ></div>
      </div>

      <div
        class="login-slider__glass relative overflow-hidden rounded-shr-24 border border-neutral-surface/80 bg-linear-to-br from-neutral-surface/80 to-neutral-surface/8 p-shr-2xl backdrop-blur-2xl backdrop-saturate-150"
      >
        <Transition name="login-fade" mode="out-in">
          <div :key="activeSlide.key">
            <h2
              style="--item-order: 2"
              class="login-slider__item font-poppins text-role-card-title tracking-role-card-title font-semibold text-neutral-text"
            >
              {{ activeSlide.title }}
            </h2>
            <p
              class="login-slider__item mt-shr-xs font-poppins text-role-label text-neutral-text-secondary"
              style="--item-order: 3"
            >
              {{ activeSlide.caption }}
            </p>
          </div>
        </Transition>

        <div
          class="mt-shr-lg flex items-center gap-shr-sm"
          role="tablist"
          aria-label="Choose slide"
        >
          <button
            v-for="(slide, index) in slides"
            :key="slide.key"
            type="button"
            role="tab"
            :aria-selected="index === activeIndex"
            :aria-label="slide.title"
            class="h-shr-sm cursor-pointer rounded-shr-pill transition-all duration-shr-slow ease-shr-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
            :class="
              index === activeIndex
                ? 'w-shr-2xl bg-brand-primary'
                : 'w-shr-sm bg-neutral-border hover:bg-brand-secondary'
            "
            @click="goTo(index)"
          ></button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Frosted glass: raised shadow + a bright inner top edge, like light catching the rim */
.login-slider__glass {
  box-shadow:
    var(--shadow-shr-raised),
    inset 0 var(--border-shr-width-1) 0 var(--color-neutral-surface);
}

/* Diagonal sheen across the glass */
.login-slider__glass::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    120deg,
    transparent 30%,
    color-mix(in srgb, var(--color-neutral-surface) calc(var(--opacity-shr-80) * 100%), transparent)
      45%,
    transparent 60%
  );
}

.login-slider__orb {
  opacity: var(--opacity-shr-80);
  animation: login-orb var(--duration-shr-ambient) var(--ease-shr-in-out) infinite;
}

.login-slider__orb--alt {
  animation-direction: reverse;
}

@keyframes login-orb {
  50% {
    transform: translate(var(--spacing-shr-6xl), calc(-1 * var(--spacing-shr-sm))) scale(1.15);
  }
}

/* Staggered entrance: each element re-mounts per slide and rises in order (--item-order). */
.login-slider__item {
  animation: login-rise var(--duration-shr-slow) var(--ease-shr-standard) both;
  animation-delay: calc(var(--duration-shr-fast) * var(--item-order, 0));
}

.login-slider__item--pop {
  animation-name: login-pop;
  animation-duration: calc(var(--duration-shr-slow) * 2);
}

/* Starts once the pop-in has finished */
.login-slider__float {
  animation: login-float var(--duration-shr-ambient) var(--ease-shr-in-out) infinite;
  animation-delay: calc(var(--duration-shr-slow) * 3);
}

@keyframes login-rise {
  from {
    opacity: 0;
    transform: translateY(var(--spacing-shr-md));
  }
}

@keyframes login-pop {
  from {
    opacity: 0;
    transform: translateY(var(--spacing-shr-2xl)) scale(0.9);
  }
}

@keyframes login-float {
  50% {
    transform: translateY(calc(-1 * var(--spacing-shr-sm)));
  }
}

.login-fade-enter-active,
.login-fade-leave-active {
  transition: opacity var(--duration-shr-standard) var(--ease-shr-standard);
}

.login-fade-enter-from,
.login-fade-leave-to {
  opacity: 0;
}

.login-slide-enter-active,
.login-slide-leave-active {
  transition:
    opacity var(--duration-shr-slow) var(--ease-shr-standard),
    transform var(--duration-shr-slow) var(--ease-shr-standard);
}

.login-slide-enter-from {
  opacity: 0;
  transform: translateX(var(--spacing-shr-lg));
}

.login-slide-leave-to {
  opacity: 0;
  transform: translateX(calc(-1 * var(--spacing-shr-lg)));
}

@media (prefers-reduced-motion: reduce) {
  .login-slider__item,
  .login-slider__float,
  .login-slider__orb {
    animation: none;
  }

  .login-slide-enter-active,
  .login-slide-leave-active,
  .login-fade-enter-active,
  .login-fade-leave-active {
    transition: none;
  }
}
</style>

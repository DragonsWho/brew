<!-- Ready looks as small pages; a click puts one on. -->
<div class="moods" role="group" aria-label="Mood">
    {#each ['Mix', 'Light', 'Dark', 'Vivid'] as name (name)}<button aria-pressed={mood === name} onclick={() => mood = name}>{t(name)}</button>{/each}
</div>
<div class="looks">
    {#if blank && mood === 'Mix'}<button class="look none" onclick={blank}>Blank</button>{/if}
    {#each shown as look (look.name)}
        {@const { head, card, taken, bar, fonts: [titleFont, textFont] } = look}
        {@const frame = (color: string) => `border:${Math.min(card.width ?? 1, 2)}px ${card.style ?? 'solid'} ${color}; border-radius:${Math.min(look.radius, 12)}px; text-align:${look.align ?? 'center'}`}
        <button class="look" aria-label={t(look.name)} aria-pressed={current === look.name} draggable={!blank} ondragstart={(e) => e.dataTransfer?.setData(LOOK, look.name)} onclick={() => onpick(look)}>
            <span class="page" style="background:{look.pattern ? `url('${look.pattern}') ` : ''}{look.page}">
                <span class="head" style="color:{head.title}; background:{head.gradient ? `linear-gradient(${head.gradient})` : head.bg ?? 'none'}; border:{head.border ? `1px solid ${head.border}` : 0}; border-radius:{Math.min(look.radius, 8)}px; font-family:'{titleFont}'">{t(look.name)}</span>
                <span class="cards">
                    <span style="background:{card.gradient ? `linear-gradient(${card.gradient})` : card.bg}; {frame(card.border)}">
                        <b style="font-family:'{titleFont}'; color:{card.title}">Sword</b><i style="font-family:'{textFont}'; color:{card.price}">Cost: 5</i><i style="font-family:'{textFont}'; color:{card.text}">Sharp steel</i>
                    </span>
                    <span style="background:{taken.bg}; {frame(taken.border)}">
                        <b style="font-family:'{titleFont}'; color:{taken.title}">Magic</b><i style="font-family:'{textFont}'; color:{taken.title}">Cost: 8</i><i style="font-family:'{textFont}'; color:{taken.text}">Taken</i>
                    </span>
                </span>
                <span class="bar" style="background:{bar.bg}; color:{bar.text}; font-family:'{textFont}'">Gold: <span style="color:{bar.plus}">12</span></span>
            </span>
        </button>
    {/each}
</div>

<script module lang="ts">
    /** Type of a dragged look; the data is its name. */
    export const LOOK = 'application/x-cafeicc-look';
</script>

<script lang="ts">
    import { t } from '$lib/store/editor/words.svelte';
    import { loadFont } from '$lib/store/editor/fonts';
    import { LOOKS, MIX, type Look } from './looks';

    let { onpick, current, blank }: { onpick: (look: Look) => void; current?: string; /** A tile for no look. */ blank?: () => void } = $props();
    let mood = $state('Mix');
    const shown = $derived(mood === 'Mix' ? MIX : LOOKS.filter((look) => look.mood === mood));
    $effect(() => { for (const name of new Set(shown.flatMap((look) => look.fonts))) loadFont(name); });
</script>

<style>
    .moods { display:flex; gap:4px; margin-bottom:10px; }
    .moods button { flex:1; padding:5px 0; border:0; border-radius:7px; background:transparent; color:inherit; }
    .moods button:hover { background:#85889438; }
    .moods [aria-pressed=true] { background:var(--action) !important; color:#fff; }
    .looks { display:grid; grid-template-columns:repeat(auto-fill, minmax(var(--looks, 136px), 1fr)); gap:10px; }
    .look { display:block; padding:0; border:0; border-radius:10px; background:none; overflow:hidden; box-shadow:0 1px 4px #0004; transition:transform .15s, box-shadow .15s; }
    .none { height:132px; border:2px dashed #6d717c; box-shadow:none; color:inherit; font:500 15px system-ui; }
    .look:hover, .look:focus-visible { transform:translateY(-2px); box-shadow:0 6px 14px #0005; }
    .look[aria-pressed=true] { outline:3px solid var(--action); outline-offset:2px; }
    .page { display:flex; flex-direction:column; height:132px; padding-top:8px; }
    .head { margin:0 9px; padding:2px 4px; font-size:15px; line-height:1.25; white-space:nowrap; overflow:hidden; }
    .cards { flex:1; display:grid; grid-template-columns:1fr 1fr; align-items:center; gap:6px; padding:0 8px; }
    .cards > span { display:block; padding:4px 5px; overflow:hidden; }
    b, i { display:block; font-style:normal; font-size:9px; line-height:1.3; white-space:nowrap; }
    b { font-size:13px; font-weight:400; line-height:1.2; }
    .bar { padding:2px; font-size:10px; }
    @media (prefers-reduced-motion:reduce) { .look { transition:none; } }
</style>

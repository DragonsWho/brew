<!-- Lab 'templates-preview' / 'start-card': the 8 upstream style templates as clickable mini previews. -->
<div class="lab-tpl-grid" class:compact>
    {#each TEMPLATES as t, i (i)}
        {@const st = t as Record<string, any>}
        <button type="button" class="lab-tpl" onclickcapture={() => onpick(i)} style="background:{st.backgroundColor}">
            <span class="lab-tpl-row" style="background:{st.rowBgColor}">
                <span class="lab-tpl-card" style="background:{st.objectBgColor}; border:{st.objectBorderIsOn ? `${st.objectBorderWidth ?? 2}px solid ${st.objectBorderColor}` : '1px solid transparent'}">
                    <b style="font-family:{st.objectTitle}; color:{st.objectTitleColor}">Choice</b>
                    <span style="font-family:{st.objectText}; color:{st.objectTextColor}">Some text of the choice</span>
                </span>
            </span>
            <span class="lab-tpl-bar" style="background:{st.barBackgroundColor}; color:{st.barTextColor}; font-family:{st.barTextFont}">Points: 10</span>
            <span class="lab-tpl-name">{TEMPLATE_NAMES[i]}</span>
        </button>
    {/each}
</div>

<script lang="ts">
    import { styleTemplates } from '../Features/style-templates';

    let { onpick, compact = false }: { onpick: (i: number) => void; compact?: boolean } = $props();
    const TEMPLATES = styleTemplates();
    // Names as on the upstream buttons, same order as styleTemplates().
    const TEMPLATE_NAMES = ['Fall', 'Book', 'Bone', 'Dark', 'Hello 2021', 'Black & Gold', 'Rainbow', 'Seeing Greens'];
</script>

<style>
    .lab-tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .lab-tpl { display: flex; flex-direction: column; padding: 10px 10px 0; border: 1px solid rgba(0,0,0,.25); border-radius: 6px; cursor: pointer; text-align: center; overflow: hidden; }
    .lab-tpl:hover { outline: 3px solid #6b2fb3; }
    .lab-tpl-row { display: block; padding: 8px; }
    .lab-tpl-card { display: flex; flex-direction: column; gap: 4px; padding: 10px 8px; border-radius: 8px; font-size: 13px; }
    .lab-tpl-card b { font-size: 17px; }
    .lab-tpl-bar { display: block; margin: 8px -10px 0; padding: 4px; font-size: 13px; }
    .lab-tpl-name { display: block; margin: 0 -10px; padding: 6px; background: #fff; color: #222; font-weight: 600; font-family: system-ui, sans-serif; }
    .compact { grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .compact .lab-tpl { padding: 4px 4px 0; }
    .compact .lab-tpl-row { padding: 3px; }
    .compact .lab-tpl-card { padding: 4px 2px; border-radius: 4px; font-size: 10px; }
    .compact .lab-tpl-card b { font-size: 12px; }
    .compact .lab-tpl-card span, .compact .lab-tpl-bar { display: none; }
    .compact .lab-tpl-name { margin: 4px -4px 0; padding: 3px 2px; font-size: 11px; font-weight: 500; }
</style>

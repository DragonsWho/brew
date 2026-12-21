<script lang="ts">
    import { currentTheme } from '$core/store/state/app.svelte';
    const { start, load }: { start: (example: boolean) => void; load: () => void } = $props();
</script>
<section class:dark={currentTheme.value === 'dark'}>
    <svg viewBox="0 0 250 142" width="220" aria-hidden="true">
        <path d="M125 12V32M70 54V42Q70 32 80 32H170Q180 32 180 42V54" fill="none" stroke="#74968d" stroke-width="2"/>
        <path d="M125 2L135 12L125 22L115 12Z" fill="#186957"/>
        <g transform="rotate(-8 70 92)">
            <rect x="29" y="46" width="82" height="90" rx="10" fill="#d9ece1"/>
            <circle cx="83" cy="71" r="13" fill="#fffbde"/>
            <path d="M36 119L55 76L74 119M72 119L87 91L103 119" fill="#77af91"/>
            <path d="M48 124L71 66L94 124" fill="#196555"/>
        </g>
        <g transform="rotate(8 180 92)">
            <rect x="139" y="46" width="82" height="90" rx="10" fill="#ffe6c6"/>
            <circle cx="180" cy="81" r="20" fill="#e58747"/>
            <path d="M146 97Q165 86 182 97T215 97M146 108Q165 97 182 108T215 108M153 119Q165 111 182 119T207 119" fill="none" stroke="#925336" stroke-width="4"/>
        </g>
    </svg>
    <h1>Where does your story begin?</h1>
    <p>A row sets the scene. Choices give your reader a path to take.<br/>Try a scene with two choices, then press Preview to play it.</p>
    <div>
        <button onclick={() => start(true)}>Try a sample row</button>
        <button onclick={() => start(false)}>Add a blank row</button>
    </div>
    <button class="load" onclick={load}>Open an existing project</button>
</section>
<style>
    section { text-align:center; background:#fff; color:#203e37; padding:clamp(36px,12vh,140px) 16px; min-height:88vh; font:15px/1.6 system-ui; }
    .dark { background:#172120; color:#eef6f5; }
    .dark p { color:#caddd7; }
    h1 { font: 500 clamp(30px,3.3vw,50px)/1.14 Georgia; letter-spacing:-.04em; margin:26px auto 16px; }
    p { color:#526562; margin:0 auto 26px; }
    button { border:1px solid #c5d6d0; background:white; border-radius:9px; padding:10px 18px; color:#176858; margin:5px; font:600 14px/1.6 system-ui; }
    div button:first-child { background:#176858; border-color:#176858; color:white; }
    button:hover { box-shadow:0 2px 8px #163b3426; }
    .load { margin-top:16px; border:none; font-weight:500; }
</style>

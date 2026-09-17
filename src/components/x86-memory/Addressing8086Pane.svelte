<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { AddressingCommandService, X86MemoryRepository, type AddressingModeId, type AddressingStep } from "@domain/x86-memory/services";
  import { parseHex } from "@domain/shared/numbers";
  import { addressingModes, editableRegisters, immediateDemo, initialMemory, initialRegisters, memoryOffsetHeaders, memoryRows, MEMORY_ROW_STRIDE, registerNames } from "@lib/registries/x86Memory";
  import Field from "@lib/ui/Field.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import { formatHex } from "@domain/shared/numbers";
  import { hexString, parseWith } from "@lib/validation";

  const repository = new X86MemoryRepository();
  const service = new AddressingCommandService(repository);

  let registers = $state({ ...initialRegisters });
  let mode = $state<AddressingModeId>("immediate");
  let output = $state<ReturnType<AddressingCommandService["execute"]> | null>(null);
  let animatedSteps = $state<readonly AddressingStep[]>([]);
  let resultVisible = $state(false);
  let lastMode = $state<AddressingModeId>("immediate");
  let registerError = $state("");

  function updateRegister(name: (typeof editableRegisters)[number], value: string): void {
    const parsed = parseWith(hexString, value);
    if (!parsed.ok) {
      registerError = `${name}: ${parsed.error}`;
      return;
    }
    registerError = "";
    registers = { ...registers, [name]: parseHex(parsed.value) };
    repository.setRegister(name, registers[name]);
  }

  function run(): void {
    output = service.execute(mode);
    registers = { ...repository.getRegisters() };
    animatedSteps = output.steps;
    resultVisible = true;
    lastMode = mode;
  }

  $effect(() => {
    if (mode === lastMode) return;
    run();
  });

  let playhead = $state(-1);

  const memoryHighlight = $derived.by(() => {
    const steps = animatedSteps;
    if (steps.length === 0) return undefined;
    const through = playhead < 0 ? steps : steps.slice(0, playhead + 1);
    for (let index = through.length - 1; index >= 0; index -= 1) {
      if (through[index]?.memoryAddress !== undefined) return through[index];
    }
    return undefined;
  });
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Registers</div>
    <div class={tw.regGrid}>
      {#each registerNames as name (name)}
        <div class={tw.reg}><div class={tw.regN}>{name}</div><div class={tw.regV}>{formatHex(registers[name])}</div></div>
      {/each}
    </div>
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Edit registers</div>
    <div class={tw.row3}>
      {#each editableRegisters as name (name)}
        <Field id="addr-{name}" label={name} error={registerError.startsWith(name + ":") ? registerError.slice(name.length + 2) : ""}>
          <input id="addr-{name}" value={formatHex(registers[name])} oninput={(event) => updateRegister(name, event.currentTarget.value)} />
        </Field>
      {/each}
    </div>
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>Addressing mode</div>
  <div class={tw.modeRow}>
    {#each addressingModes as option (option.id)}
      <button class="{tw.modeBtn} {mode === option.id ? tw.modeBtnOn : ''}" onclick={() => { mode = option.id as AddressingModeId; run(); }}>{option.label}</button>
    {/each}
  </div>
  <div class={tw.instr}>{output?.instruction ?? immediateDemo.instruction}</div>
  <button class="{tw.btn} {tw.btnPrimary}" onclick={run}>▶ Run animation</button>
</div>

<div class={tw.grid2}>
  <VisualizationPane
    title="Visualization"
    steps={animatedSteps}
    bind:playhead
    autoplay={true}
    idleHint="Run the animation to visualize addressing."
  >
    {#if output && resultVisible}
      <div class={tw.result}>
        <div class={tw.resultL}>Result</div>
        <div class={tw.resultV}>{output.result.value}</div>
        <div class={tw.resultN}>{output.result.note}</div>
      </div>
    {/if}
  </VisualizationPane>
  <div class="{tw.card} sticky top-3 self-start">
    <div class={tw.cardTitle}>Memory — Test 1 table</div>
    <div class={tw.scrollX}>
      <table class={tw.tableMem}>
        <thead>
          <tr><th class={tw.tableMemHead}>Addr</th>{#each memoryOffsetHeaders() as header (header)}<th class={tw.tableMemHead}>{header}</th>{/each}</tr>
        </thead>
        <tbody>
          {#each memoryRows as base (base)}
            <tr>
              <td class="{tw.tableMemCell} bg-raised text-left font-medium text-accent-ink">{formatHex(base, 5)}H</td>
              {#each Array.from({ length: MEMORY_ROW_STRIDE }, (_, offset) => base + offset) as address (address)}
                <td class="{tw.tableMemCell} {memoryHighlight?.memoryAddress === address
                  ? 'bg-ok-strong font-bold text-ok-ink'
                  : memoryHighlight?.word && memoryHighlight.memoryAddress === address - 1
                    ? 'bg-accent-fill font-bold text-accent-ink'
                    : ''}">{formatHex(initialMemory[address] ?? 0xff, 2)}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

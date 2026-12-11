<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { runAddressing, type AddressingResult, type AddressingModeId, type AddressingStep } from "@domain/x86-memory/services";
  import { parseHex } from "@domain/shared/numbers";
  import { addressingModes, editableRegisters, immediateDemo, initialMemory, initialRegisters, memoryOffsetHeaders, memoryRows, MEMORY_ROW_STRIDE, registerNames } from "@lib/registries/x86Memory";
  import Button from "@lib/ui/Button.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import ModeToggle from "@lib/ui/ModeToggle.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import { formatHex } from "@domain/shared/numbers";
  import { hexString, parseWith } from "@lib/validation";

  /** User-entered input registers; every run starts from these, never from a previous result. */
  let inputs = $state({ ...initialRegisters });
  let registers = $state({ ...initialRegisters });
  let mode = $state<AddressingModeId>("immediate");
  let output = $state<AddressingResult | null>(null);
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
    inputs = { ...inputs, [name]: parseHex(parsed.value) };
    registers = { ...registers, [name]: inputs[name] };
  }

  function run(): void {
    const ran = runAddressing(mode, inputs);
    output = ran.output;
    registers = { ...ran.registers };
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

<Grid>
  <Card title="Registers">
    <div class={tw.regGrid}>
      {#each registerNames as name (name)}
        <div class={tw.reg}><div class={tw.regN}>{name}</div><div class={tw.regV}>{formatHex(registers[name])}</div></div>
      {/each}
    </div>
  </Card>
  <Card title="Edit registers">
    <div class={tw.row3}>
      {#each editableRegisters as name (name)}
        <Field id="addr-{name}" label={name} error={registerError.startsWith(name + ":") ? registerError.slice(name.length + 2) : ""}>
          <input id="addr-{name}" value={formatHex(inputs[name])} oninput={(event) => updateRegister(name, event.currentTarget.value)} />
        </Field>
      {/each}
    </div>
  </Card>
</Grid>

<Card title="Addressing mode">
  <ModeToggle options={addressingModes} value={mode} onselect={(id) => { mode = id as AddressingModeId; run(); }} />
  <Callout variant="code">{output?.instruction ?? immediateDemo.instruction}</Callout>
  <Button variant="primary" label="▶ Run animation" onclick={run} />
  {#if output?.error}<ErrorText error={output.error} />{/if}
</Card>

<Grid>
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
  <Card title="Memory — Test 1 table" class="sticky top-3 self-start">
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
  </Card>
</Grid>

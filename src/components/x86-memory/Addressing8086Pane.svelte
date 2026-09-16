<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { AddressingCommandService, X86MemoryRepository, type AddressingModeId, type AddressingStep } from "@domain/x86-memory/services";
  import { parseHex } from "@domain/shared/numbers";
  import { addressingModes, editableRegisters, initialMemory, initialRegisters, memoryRows, registerNames } from "@lib/registries/x86Memory";
  import Field from "@lib/ui/Field.svelte";
  import StepList from "@lib/ui/StepList.svelte";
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

  const memoryHighlight = $derived(output?.steps.find((step) => step.memoryAddress !== undefined));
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
  <div class={tw.instr}>{output?.instruction ?? "MOV AX, F231H"}</div>
  <button class="{tw.btn} {tw.btnPrimary}" onclick={run}>▶ Run animation</button>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Steps</div>
    <StepList steps={animatedSteps} />
    {#if output && resultVisible}
      <div class={tw.result}>
        <div class={tw.resultL}>Result</div>
        <div class={tw.resultV}>{output.result.value}</div>
        <div class={tw.resultN}>{output.result.note}</div>
      </div>
    {/if}
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Memory — Test 1 table</div>
    <div class={tw.scrollX}>
      <table class={tw.tableMem}>
        <thead>
          <tr><th class={tw.tableMemHead}>Addr</th><th class={tw.tableMemHead}>+0</th><th class={tw.tableMemHead}>+1</th><th class={tw.tableMemHead}>+2</th><th class={tw.tableMemHead}>+3</th><th class={tw.tableMemHead}>+4</th><th class={tw.tableMemHead}>+5</th><th class={tw.tableMemHead}>+6</th><th class={tw.tableMemHead}>+7</th></tr>
        </thead>
        <tbody>
          {#each memoryRows as base (base)}
            <tr>
              <td class="{tw.tableMemCell} bg-raised text-left font-medium text-accent-ink">{formatHex(base, 5)}H</td>
              {#each Array.from({ length: 8 }, (_, offset) => base + offset) as address (address)}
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

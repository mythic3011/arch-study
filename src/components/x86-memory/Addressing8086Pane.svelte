<script lang="ts">
  import { AddressingCommandService, X86MemoryRepository, type AddressingModeId, type AddressingStep } from "@domain/x86-memory/services";
  import { addressingModes, initialMemory, initialRegisters, memoryRows, registerNames } from "@lib/registries/x86Memory";
  import StepList from "@lib/ui/StepList.svelte";
  import { formatHex } from "@domain/shared/numbers";

  const repository = new X86MemoryRepository();
  const service = new AddressingCommandService(repository);

  const editableRegisters = Object.freeze(["AX", "BX", "DS", "DI", "SI", "BP"] as const);
  let registers = $state({ ...initialRegisters });
  let mode = $state<AddressingModeId>("immediate");
  let output = $state<ReturnType<AddressingCommandService["execute"]> | null>(null);
  let animatedSteps = $state<readonly AddressingStep[]>([]);
  let resultVisible = $state(false);
  let lastMode = $state<AddressingModeId>("immediate");

  function updateRegister(name: (typeof editableRegisters)[number], value: string): void {
    registers = { ...registers, [name]: Number.parseInt(value, 16) || 0 };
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

<div class="grid2" style="margin-bottom:1rem">
  <div class="card">
    <div class="card-title">Registers</div>
    <div class="reg-grid">
      {#each registerNames as name (name)}
        <div class="reg"><div class="reg-n">{name}</div><div class="reg-v">{formatHex(registers[name])}</div></div>
      {/each}
    </div>
  </div>
  <div class="card">
    <div class="card-title">Edit registers</div>
    <div class="row3">
      {#each editableRegisters as name (name)}
        <div class="field">
          <label for="addr-{name}">{name}</label>
          <input id="addr-{name}" value={formatHex(registers[name])} oninput={(event) => updateRegister(name, event.currentTarget.value)} />
        </div>
      {/each}
    </div>
  </div>
</div>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">Addressing mode</div>
  <div class="mode-row">
    {#each addressingModes as option (option.id)}
      <button class="mode-btn" class:on={mode === option.id} onclick={() => { mode = option.id as AddressingModeId; run(); }}>{option.label}</button>
    {/each}
  </div>
  <div class="instr-display">{output?.instruction ?? "MOV AX, F231H"}</div>
  <button class="btn primary" onclick={run}>▶ Run animation</button>
</div>

<div class="grid2">
  <div class="card">
    <div class="card-title">Steps</div>
    <StepList steps={animatedSteps} />
    {#if output && resultVisible}
      <div class="result">
        <div class="result-l">Result</div>
        <div class="result-v">{output.result.value}</div>
        <div class="result-n">{output.result.note}</div>
      </div>
    {/if}
  </div>
  <div class="card">
    <div class="card-title">Memory — Test 1 table</div>
    <div class="mem-wrap">
      <table class="mem">
        <thead>
          <tr><th>Addr</th><th>+0</th><th>+1</th><th>+2</th><th>+3</th><th>+4</th><th>+5</th><th>+6</th><th>+7</th></tr>
        </thead>
        <tbody>
          {#each memoryRows as base (base)}
            <tr>
              <td class="addr">{formatHex(base, 5)}H</td>
              {#each Array.from({ length: 8 }, (_, offset) => base + offset) as address (address)}
                <td class:hit={memoryHighlight?.memoryAddress === address}
                    class:lo={Boolean(memoryHighlight?.word && memoryHighlight.memoryAddress === address - 1)}>
                  {formatHex(initialMemory[address] ?? 0xff, 2)}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

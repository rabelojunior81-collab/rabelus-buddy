import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { indexGaps, staleProposals, stampProblems, statusMainLag, milestoneGaps, syncStatusMain } from '../lib/surfaces.mjs';
import { startSession, currentSession } from '../lib/bus.mjs';

function repo(files) {
  const r = mkdtempSync(join(tmpdir(), 'buddy-surf-'));
  execFileSync('git', ['init', '-q', '-b', 'main', r]);
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(r, p)), { recursive: true });
    writeFileSync(join(r, p), c);
  }
  return r;
}
function commit(r, iso, msg = 'c', merge = false) {
  execFileSync('git', ['add', '-A'], { cwd: r });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', msg], {
    cwd: r, env: { ...process.env, GIT_AUTHOR_DATE: iso, GIT_COMMITTER_DATE: iso },
  });
  return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: r, encoding: 'utf8' }).trim();
}

test('índices: ficha, ADR (com estado), SPEC e revisão de pesquisa fora do índice são lacunas', () => {
  const r = repo({
    'docs/20-conhecimento/README.md': '[a.md](./a.md)',
    'docs/20-conhecimento/a.md': 'x',
    'docs/20-conhecimento/b.md': 'x',
    'docs/60-decisoes/README.md': '| [0001](./0001-x.md) | X | aceita |\n| [0002](./0002-y.md) | Y | proposta |',
    'docs/60-decisoes/0001-x.md': '---\nstatus: aceita\n---',
    'docs/60-decisoes/0002-y.md': '---\nstatus: aceita (2026-10-15)\n---',
    'docs/60-decisoes/0003-z.md': '---\nstatus: proposta\n---',
    'docs/40-specs/README.md': 'Ainda não há SPECs.',
    'docs/40-specs/0001-nucleo/SPEC.md': 'x',
  });
  const g = indexGaps(r).join('\n');
  assert.match(g, /b\.md.*fora do índice/);
  assert.doesNotMatch(g, /\ba\.md/);
  assert.match(g, /0002.*índice diz "proposta".*ADR diz "aceita"/);
  assert.match(g, /0003-z\.md.*fora do índice/);
  assert.match(g, /0001-nucleo.*fora do índice/);
});

test('ADR aceita citada como proposta em documento vivo é lacuna; registros e diário não contam', () => {
  const r = repo({
    'docs/60-decisoes/0013-m.md': '---\nstatus: aceita (2026-10-15)\n---',
    'docs/50-planos/ROADMAP.md': 'Web UI (stack: ADR 0013, proposta)',
    '.buddy-dev/STATUS.md': '(3) stack mobile, [ADR 0013](../docs/60-decisoes/0013-stack-mobile-e-web.md) proposta e aguardando o Pai',
    'docs/registros/2026-10-15T010101-0300-x.md': 'ADR 0013 proposta',
    '.buddy-dev/diario/2026-10-15.md': 'ADR 0013 (proposta)',
  });
  const g = staleProposals(r);
  assert.equal(g.length, 2);
  assert.match(g.join('\n'), /ROADMAP\.md/);
  assert.match(g.join('\n'), /STATUS\.md/);
});

test('carimbo "Atualizado em" atrás do último commit do arquivo, ou no futuro, é lacuna', () => {
  const r = repo({
    'docs/50-planos/ROADMAP.md': '**Atualizado em:** 2026-10-14T12:10:00-03:00',
    'docs/50-planos/PLANO-MACRO.md': '**Atualizado em:** 2026-10-15T03:50:00-03:00',
    '.buddy-dev/STATUS.md': '**Atualizado em:** 2026-10-15T09:00:00-03:00',
  });
  commit(r, '2026-10-15T04:00:00-03:00');
  const g = stampProblems(r, { now: new Date('2026-10-15T04:05:00-03:00') }).join('\n');
  assert.match(g, /ROADMAP\.md.*desatualizado/);
  assert.doesNotMatch(g, /PLANO-MACRO/);
  assert.match(g, /STATUS\.md.*no futuro/);
});

test('STATUS com a main mais de um merge atrás da base é lacuna', () => {
  const r = repo({ 'a.txt': '1' });
  const m0 = commit(r, '2026-10-15T01:00:00-03:00');
  const m1 = commit(r, '2026-10-15T02:00:00-03:00');
  commit(r, '2026-10-15T03:00:00-03:00');
  const lag = (h) => statusMainLag(r, { statusText: `| \`main\` | \`${h}\` (Merge) |`, base: 'HEAD' });
  assert.equal(lag(m1).problem, null);
  assert.match(lag(m0).problem, /2 commit\(s\) de primeiro pai atrás/);
  assert.match(lag('deadbee').problem, /não existe/);
});

// Lacuna de 2026-10-18: a CI da main reprovava todo merge, porque o merge que leva o STATUS não pode
// citar a si mesmo. Na main, a medida parte do primeiro pai do merge, a mesma base que o PR enxergou.
test('STATUS na main logo depois do merge: o próprio merge não conta; a regra do PR continua valendo', () => {
  const git = (r, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: r, encoding: 'utf8' }).trim();
  const r = repo({ 'a.txt': '1' });
  const mA = commit(r, '2026-10-15T00:30:00-03:00');
  const m0 = commit(r, '2026-10-15T01:00:00-03:00');
  commit(r, '2026-10-15T02:00:00-03:00');
  git(r, 'checkout', '-q', '-b', 'feat/x');
  commit(r, '2026-10-15T03:00:00-03:00', 'trabalho da branch');
  git(r, 'checkout', '-q', 'main');
  git(r, 'merge', '-q', '--no-ff', '-m', 'Merge #2', 'feat/x');
  const lag = (h) => statusMainLag(r, { statusText: `| \`main\` | \`${h}\` (Merge) |`, base: 'HEAD' });
  // No PR, o STATUS citando m0 estava 1 atrás da base (tolerado); na main, o merge não pode mudar o veredito.
  assert.equal(lag(m0).problem, null, 'o mesmo atraso que o PR aprovou');
  assert.match(lag(mA).problem, /2 commit\(s\) de primeiro pai atrás/, 'dois de atraso continuam reprovados');
});

// Achado de 2026-11-29: um PR só de documento reprovou na CI porque a main do STATUS estava 2 merges atrás,
// e um deles (#99) só trazia registro do ledger. Bastidor não muda o estado do produto que o STATUS descreve.
test('STATUS atrasado só por merges de bastidor (ledger, diário, CHANGELOG e LEARNING-CURVE do .buddy-dev) não é lacuna; código e commit misto contam', () => {
  const put = (r, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(dirname(join(r, p)), { recursive: true }); writeFileSync(join(r, p), c); } };
  const r = repo({ 'a.txt': '1' });
  const m0 = commit(r, '2026-10-15T01:00:00-03:00');
  put(r, { '.buddy-dev/bus/ledger/2026/10/15/x-claim.json': '{}' });
  commit(r, '2026-10-15T02:00:00-03:00');
  put(r, { '.buddy-dev/diario/2026-10-15.md': 'd', '.buddy-dev/CHANGELOG.md': 'c', '.buddy-dev/LEARNING-CURVE.md': 'l' });
  commit(r, '2026-10-15T03:00:00-03:00');
  const lag = (h) => statusMainLag(r, { statusText: `| \`main\` | \`${h}\` (Merge) |`, base: 'HEAD' });
  assert.equal(lag(m0).problem, null, 'três commits, todos de bastidor');
  put(r, { 'src/x.ts': 'codigo' });
  commit(r, '2026-10-15T04:00:00-03:00');
  assert.equal(lag(m0).problem, null, 'um de código é a tolerância de sempre');
  put(r, { '.buddy-dev/bus/ledger/2026/10/15/y-claim.json': '{}', 'docs/20-conhecimento/f.md': 'ficha' });
  commit(r, '2026-10-15T05:00:00-03:00');
  assert.match(lag(m0).problem, /2 commit\(s\) de primeiro pai atrás/, 'ledger junto com documento conta');
});

test('sub-fase concluída no plano: precisa estar no CHANGELOG da raiz, e a última, no Estado dos dois READMEs', () => {
  const plano = '- [x] **M0.1 CLI**\n- [x] **M0.2 Log**:\n  - [x] **M0.2a Banco**\n  - **M0.2b IPC**\n- [ ] **M0.3 Efeitos**\n';
  const ok = repo({
    'docs/50-planos/m0/PLANO.md': plano,
    'CHANGELOG.md': '- CLI (M0.1)\n- Log (M0.2, com a M0.2a)\n',
    'README.md': '> **Estado:** M0.2a feita.',
    'README.en.md': '> **Status:** M0.2a done.',
  });
  assert.deepEqual(milestoneGaps(ok), []);
  const bad = repo({
    'docs/50-planos/m0/PLANO.md': plano,
    'CHANGELOG.md': '- CLI (M0.1)\n',
    'README.md': '> **Estado:** M0.1 feita.',
    'README.en.md': '> **Status:** M0.2a done.',
  });
  const g = milestoneGaps(bad).join('\n');
  assert.match(g, /CHANGELOG\.md.*M0\.2a/);
  assert.match(g, /CHANGELOG\.md.*M0\.2\b/);
  assert.match(g, /README\.md.*M0\.2a/);
  assert.doesNotMatch(g, /README\.en\.md/);
  assert.doesNotMatch(g, /M0\.2b|M0\.3/, 'sub-fase aberta não cobra');
});

test('carimbo velho em arquivo alterado e ainda não commitado já é lacuna (pega antes do commit, não só na CI)', () => {
  const r = repo({ 'docs/50-planos/ROADMAP.md': '**Atualizado em:** 2026-10-15T03:50:00-03:00\n' });
  commit(r, '2026-10-15T04:00:00-03:00');
  const now = new Date('2026-10-17T08:00:00-03:00');
  assert.deepEqual(stampProblems(r, { now }), [], 'sem alteração, o último commit manda');
  writeFileSync(join(r, 'docs/50-planos/ROADMAP.md'), '**Atualizado em:** 2026-10-15T03:50:00-03:00\nlinha nova\n');
  assert.match(stampProblems(r, { now }).join('\n'), /ROADMAP\.md.*desatualizado.*alterado e não commitado/);
});

// Evolução de 2026-10-18: depois de cada merge, a linha da main no STATUS ficava atrasada e o gancho barrava o commit.
// O bd status-main reescreve a linha da main e a contagem de PRs a partir do próprio git.
test('status-main: reescreve a main e a contagem de PRs pelo git, com o assunto curto do merge', () => {
  const git = (r, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: r, encoding: 'utf8' }).trim();
  const r = repo({ '.buddy-dev/STATUS.md': '# STATUS\n\n| Item | Estado |\n|---|---|\n| `main` | `aaaaaaa` (Merge #1: velho), CI verde |\n| PRs mergeados | #1–#1, por merge commit, pelo buddy-dev (ADR 0003) |\n' });
  commit(r, '2026-10-15T01:00:00-03:00');
  git(r, 'checkout', '-q', '-b', 'feat/x');
  commit(r, '2026-10-15T02:00:00-03:00', 'trabalho');
  git(r, 'checkout', '-q', 'main');
  git(r, 'merge', '-q', '--no-ff', '-m', 'Merge #61: docs: fechamento da sessão 30aa5d (diário, post) (CI verde)', 'feat/x');
  const head = git(r, 'rev-parse', '--short=7', 'HEAD');
  const changed = syncStatusMain(r, { base: 'HEAD' });
  assert.equal(changed, true);
  const s = readFileSync(join(r, '.buddy-dev/STATUS.md'), 'utf8');
  assert.match(s, new RegExp(`\| \`main\` \| \`${head}\` \(Merge #61: docs: fechamento da sessão 30aa5d\), CI verde \|`));
  assert.match(s, /\| PRs mergeados \| #1–#61,/);
  assert.equal(statusMainLag(r, { base: 'HEAD' }).problem, null);
  assert.equal(syncStatusMain(r, { base: 'HEAD' }), false, 'já em dia: nada muda');
});

test('cópias de worktrees de subagentes (.claude/worktrees) não são documento vivo deste checkout (piloto de paralelismo)', () => {
  const r = repo({
    'docs/60-decisoes/0013-m.md': '---\nstatus: aceita (2026-10-15)\n---',
    'docs/50-planos/ROADMAP.md': 'Web UI (stack: ADR 0013, proposta)',
    '.claude/worktrees/agent-x/docs/50-planos/ROADMAP.md': 'Web UI (stack: ADR 0013, proposta)',
    '.claude/worktrees/agent-x/.buddy-dev/LEARNING-CURVE.md': 'ADR 0013 (proposta)',
  });
  const g = staleProposals(r);
  assert.equal(g.length, 1, g.join('\n'));
  assert.match(g[0], /^docs\/50-planos\/ROADMAP\.md/);
});

// Lacuna de 2026-10-25: o status-main copia o título do último merge na linha da main do STATUS ("ADR 0019 proposta"
// era verdade naquele merge), e a regra das propostas barrava o commit seguinte ao aceite. Título de commit citado é
// histórico; o resto do STATUS continua conferido.
test('a linha da main no STATUS (título de commit citado) não conta como proposta viva; o resto do STATUS conta', () => {
  const r = repo({
    'docs/60-decisoes/0019-c.md': '---\nstatus: aceita (2026-10-25)\n---',
    '.buddy-dev/STATUS.md': '| `main` | `eff4bab` (Merge #84: feat(m2): spike; ADR 0019 proposta (MXC)), CI verde |\n',
  });
  assert.deepEqual(staleProposals(r), []);
  writeFileSync(join(r, '.buddy-dev/STATUS.md'), '| `main` | `eff4bab` (Merge #84: ADR 0019 proposta) |\n**Agora:** ADR 0019 proposta: MXC\n');
  const g = staleProposals(r);
  assert.equal(g.length, 1, g.join('\n'));
  assert.match(g[0], /Agora/);
});

// Lacuna de 2026-10-20: o status-main trocava a linha da main e o carimbo, mas deixava o **Por:** com a sessão
// anterior, como se outra sessão tivesse escrito o estado. O Por passa a ser o id da sessão aberta deste worktree.
test('status-main: com sessão aberta, o **Por:** do carimbo vira o id da sessão', () => {
  const git = (r, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: r, encoding: 'utf8' }).trim();
  const r = repo({ '.buddy-dev/STATUS.md': '# STATUS\n\n**Atualizado em:** 2026-10-15T01:00:00-03:00 (`bd now --verify`) · **Por:** sessao-velha\n\n| Item | Estado |\n|---|---|\n| `main` | `aaaaaaa` (Merge #1: velho), CI verde |\n| PRs mergeados | #1–#1, por merge commit |\n' });
  commit(r, '2026-10-15T01:00:00-03:00');
  git(r, 'checkout', '-q', '-b', 'feat/x');
  commit(r, '2026-10-15T02:00:00-03:00', 'trabalho');
  git(r, 'checkout', '-q', 'main');
  git(r, 'merge', '-q', '--no-ff', '-m', 'Merge #62: docs: teste do Por (CI verde)', 'feat/x');
  startSession(r, { harness: 'sessao-nova', model: 'modelo-teste', scope: 'teste do Por' });
  const id = currentSession(r).id;
  const warnings = [];
  assert.equal(syncStatusMain(r, { base: 'HEAD', warnings }), true);
  const s = readFileSync(join(r, '.buddy-dev/STATUS.md'), 'utf8');
  assert.match(s, new RegExp(`\\*\\*Por:\\*\\* ${id}\\n`));
  assert.doesNotMatch(s, /sessao-velha/);
  assert.deepEqual(warnings, [], 'com sessão aberta não há aviso');
});

test('status-main: sem sessão aberta, o **Por:** antigo fica e o comando avisa que não foi trocado', () => {
  const git = (r, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: r, encoding: 'utf8' }).trim();
  const r = repo({ '.buddy-dev/STATUS.md': '# STATUS\n\n**Atualizado em:** 2026-10-15T01:00:00-03:00 (`bd now --verify`) · **Por:** sessao-velha\n\n| Item | Estado |\n|---|---|\n| `main` | `aaaaaaa` (Merge #1: velho), CI verde |\n| PRs mergeados | #1–#1, por merge commit |\n' });
  commit(r, '2026-10-15T01:00:00-03:00');
  git(r, 'checkout', '-q', '-b', 'feat/x');
  commit(r, '2026-10-15T02:00:00-03:00', 'trabalho');
  git(r, 'checkout', '-q', 'main');
  git(r, 'merge', '-q', '--no-ff', '-m', 'Merge #63: docs: teste sem sessão (CI verde)', 'feat/x');
  assert.equal(currentSession(r), null);
  const warnings = [];
  assert.equal(syncStatusMain(r, { base: 'HEAD', warnings }), true, 'a linha da main e a contagem mudam mesmo sem sessão');
  const s = readFileSync(join(r, '.buddy-dev/STATUS.md'), 'utf8');
  assert.match(s, /\*\*Por:\*\* sessao-velha\n/, 'o Por antigo permanece');
  assert.deepEqual(warnings, ['sem sessão aberta: o Por não foi trocado']);
});

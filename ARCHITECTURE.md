# Arquitetura do PulseDesk

## 1. Visao geral

O PulseDesk e um aplicativo desktop de planejamento diario, foco com Pomodoro e anotacoes rapidas.

O projeto usa uma arquitetura hibrida:

- **React 18** para a interface e o estado da aplicacao.
- **TypeScript** para tipagem no frontend.
- **Vite** para desenvolvimento e empacotamento dos arquivos web.
- **Tailwind CSS v4** para estilos utilitarios.
- **Tauri 2** para criar uma aplicacao desktop nativa.
- **Rust** para iniciar o runtime nativo e empacotar o aplicativo.
- **localStorage** para persistencia dos dados no dispositivo.

```mermaid
flowchart TD
    U[Usuario] --> UI[Interface React]
    UI --> H[Hooks e estado React]
    H --> LS[(localStorage)]
    UI --> WV[WebView]
    WV --> TA[Tauri Runtime]
    TA --> SO[Sistema operacional]
    RU[Rust] --> TA
```

Nao existe, nesta versao, um servidor backend, banco de dados SQL ou API HTTP propria. A maior parte da logica de negocio funciona inteiramente no frontend.

## 2. Estrutura do projeto

```text
pulse-desk/
├── index.html                 Entrada HTML da interface
├── package.json               Dependencias e scripts Node
├── vite.config.ts             Configuracao do Vite
├── tsconfig.json              Configuracao TypeScript
├── src/
│   ├── main.tsx               Inicializacao da raiz React
│   ├── App.tsx                Componentes e logica da aplicacao
│   └── App.css                Importacao do Tailwind CSS
└── src-tauri/
    ├── tauri.conf.json        Configuracao da janela e do empacotamento
    ├── Cargo.toml             Dependencias Rust
    ├── capabilities/
    │   └── default.json       Permissoes da aplicacao
    ├── build.rs               Script de configuracao de build
    └── src/
        ├── main.rs            Ponto de entrada do executavel
        └── lib.rs             Inicializacao do runtime Tauri
```

## 3. Frontend

### Inicializacao

O arquivo [index.html](index.html) fornece o elemento HTML `root`.

O [src/main.tsx](src/main.tsx) executa os seguintes passos:

1. Importa o React e o componente `App`.
2. Localiza o elemento `#root`.
3. Cria uma raiz React.
4. Renderiza `App` dentro de `React.StrictMode`.

O `React.StrictMode` ajuda a detectar problemas durante o desenvolvimento.

### Componente principal

A maior parte da aplicacao esta implementada em [src/App.tsx](src/App.tsx).

As regras reutilizaveis foram separadas em modulos menores:

- [src/types.ts](src/types.ts): modelos Zod e tipos TypeScript;
- [src/storage.ts](src/storage.ts): leitura e escrita segura no localStorage;
- [src/hooks/usePomodoro.ts](src/hooks/usePomodoro.ts): timer Pomodoro e sessoes;
- [src/components/Toast.tsx](src/components/Toast.tsx): notificacoes da interface.

Esse arquivo concentra:

- modelos das tarefas e notas;
- estado da interface;
- timer Pomodoro;
- filtros e busca;
- criacao, alteracao e exclusao de dados;
- exportacao e importacao JSON;
- renderizacao das tres areas da interface.

### Interface em tres areas

```text
+--------------------------------------------------------------+
| Cabecalho: data, exportar e importar                         |
+--------------------+----------------+------------------------+
| Agenda e Pomodoro  | Lista de notas | Editor da nota ativa   |
|                    |                |                        |
| - timer            | - busca        | - titulo               |
| - tarefa ativa     | - categorias   | - categoria            |
| - rotina do dia    | - fixadas      | - fixar/excluir        |
| - filtros          | - selecao      | - texto                |
+--------------------+----------------+------------------------+
```

#### Coluna da agenda

Gerencia os modos Pomodoro:

- foco: 25 minutos;
- pausa curta: 5 minutos;
- pausa longa: 15 minutos.

Tambem permite criar tarefas, atribuir horario, categoria e prioridade, marcar conclusao, remover tarefas e limpar tarefas concluidas.

#### Coluna das notas

Permite criar e selecionar notas, pesquisar por titulo ou conteudo e mostrar notas fixadas antes das outras.

#### Coluna do editor

Edita a nota ativa. Alteracoes no titulo, categoria, conteudo ou estado de fixacao sao imediatamente refletidas no estado React.

## 4. Modelos de dados

### Tarefa

```typescript
interface Task {
  id: string;
  text: string;
  time: string;
  completed: boolean;
  category: Category;
  priority: Priority;
}
```

Categorias:

- `Trabalho`
- `Projeto IA`
- `Pessoal`
- `Estudos`

Prioridades:

- `Alta`
- `Média`
- `Baixa`

Os identificadores usam `crypto.randomUUID()`.

### Nota

```typescript
interface Note {
  id: string;
  title: string;
  content: string;
  category: Category;
  pinned: boolean;
  updatedAt: string;
}
```

O campo `updatedAt` guarda um horario apresentado no formato local. Ele nao representa um timestamp ISO completo.

## 5. Estado React

O frontend utiliza estes hooks principais:

| Hook | Utilizacao |
|---|---|
| `useState` | Mantem tarefas, notas, filtros, timer e selecoes |
| `useEffect` | Persiste dados e controla o intervalo do timer |
| `useMemo` | Filtra tarefas e ordena notas |

Os estados principais sao:

- `tasks`: lista de tarefas;
- `notes`: lista de notas;
- `activeNoteId`: identificador da nota aberta;
- `searchQuery`: texto da busca de notas;
- `taskFilter`: categoria utilizada para filtrar tarefas;
- `pomodoroMode`: modo atual do Pomodoro;
- `secondsLeft`: tempo restante;
- `isRunning`: indica se o timer esta ativo;
- `activeTaskId`: tarefa associada ao timer;
- `sessionsCompleted`: quantidade de sessoes de foco concluidas.

## 6. Persistencia

O aplicativo usa `localStorage` no WebView.

| Dado | Chave |
|---|---|
| Tarefas | `pulsedesk_tasks_v3` |
| Notas | `pulsedesk_notes_v3` |

O fluxo de persistencia das tarefas e notas e:

```mermaid
flowchart LR
    E[Evento do usuario] --> S[Atualizacao do useState]
    S --> EF[useEffect]
    EF --> J[JSON.stringify]
    J --> LS[(localStorage)]
```

Ao iniciar o frontend:

1. Cada estado tenta ler sua chave no `localStorage`.
2. O conteudo JSON existente e convertido em objetos JavaScript.
3. Quando nao existe dados persistidos, sao usadas listas vazias ou as notas padrao.

As leituras e escritas passam pelos validadores de [src/types.ts](src/types.ts) e
pelo modulo seguro de [src/storage.ts](src/storage.ts). Dados corrompidos ou fora
do schema caem em valores seguros em vez de quebrar a inicializacao.

Consequencias desta implementacao:

- os dados ficam no perfil local do sistema;
- nao existe sincronizacao em nuvem;
- nao existe banco de dados Rust ou SQLite;
- os dados podem ser perdidos ao limpar os dados do navegador/WebView;
- exportacao e importacao sao a unica forma atual de transferir um backup.

## 7. Exportacao e importacao

### Exportacao

O botao de exportacao cria um objeto JSON com:

```typescript
{
  exportedAt: string;
  tasks: Task[];
  notes: Note[];
}
```

Em seguida, cria um `Blob`, gera uma URL temporaria e inicia o download de um arquivo chamado `pulsedesk-backup-AAAA-MM-DD.json`.

### Importacao

A importacao usa `FileReader` para ler o arquivo selecionado.

Se o JSON for valido:

- uma lista `tasks` substitui as tarefas atuais;
- uma lista `notes` substitui as notas atuais;
- a primeira nota importada passa a ser a nota ativa.

Arquivos invalidos ou sem os campos esperados exibem uma mensagem de erro.

Antes de importar, o usuario confirma a substituicao dos dados atuais. A estrutura
do arquivo e validada com Zod e dados com categorias, prioridades ou campos
obrigatorios invalidos sao rejeitados.

## 8. Timer Pomodoro

O timer usa `setInterval` com periodo de um segundo.

```mermaid
flowchart TD
    I[Usuario inicia o timer] --> R{isRunning}
    R -- nao --> A[Timer parado]
    R -- sim --> T[Intervalo de 1 segundo]
    T --> D[secondsLeft menos 1]
    D --> Z{secondsLeft chegou a zero?}
    Z -- nao --> T
    Z -- sim --> P[Timer para]
    P --> F{Modo foco?}
    F -- sim --> C[sessionsCompleted aumenta]
    F -- nao --> FIM[Fim da pausa]
```

Ao encerrar o efeito, o intervalo e removido com `clearInterval`. Isso evita timers simultaneos quando o estado do componente muda.

O timer foi isolado no hook [src/hooks/usePomodoro.ts](src/hooks/usePomodoro.ts).
As sessoes concluidas ficam registradas no localStorage por data.

## 9. Camada Tauri

### Entrada Rust

O executavel nativo inicia em [src-tauri/src/main.rs](src-tauri/src/main.rs).

Esse arquivo chama a biblioteca Rust definida em [src-tauri/src/lib.rs](src-tauri/src/lib.rs):

```rust
tauri::Builder::default()
    .run(tauri::generate_context!())
```

A inicializacao faz o seguinte:

1. Cria o runtime Tauri.
2. Carrega o contexto gerado pela configuracao.
3. Cria a janela configurada.
4. Renderiza o frontend dentro da WebView nativa.

Atualmente, `lib.rs` nao registra comandos Rust nem plugins adicionais.

### Configuracao da janela

O arquivo [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) define:

- nome do produto;
- identificador: `com.fstorresneto.pulsedesk`;
- titulo da janela;
- tamanho inicial de 1024 por 680;
- janela redimensionavel;
- URL de desenvolvimento;
- pasta de build do frontend.

A permissao de aplicacao esta em [src-tauri/capabilities/default.json](src-tauri/capabilities/default.json) e concede as permissoes principais da janela `main`.

## 10. Configuracao do Vite

O [vite.config.ts](vite.config.ts) configura:

- plugin React;
- plugin Tailwind CSS;
- porta fixa `1420`;
- modo estrito da porta;
- exclusao de `src-tauri` da observacao do Vite.

O TypeScript esta configurado em modo estrito em [tsconfig.json](tsconfig.json).

## 11. Fluxo de desenvolvimento

```text
npm run tauri dev
        |
        v
Tauri executa beforeDevCommand
        |
        v
npm run dev
        |
        v
Vite inicia em localhost:1420
        |
        v
Tauri abre a URL em uma janela nativa
```

Os processos envolvidos sao:

1. Vite serve o frontend React.
2. Tauri inicia o runtime Rust.
3. A WebView carrega a URL do Vite.
4. `main.tsx` monta o componente `App`.

## 12. Fluxo de build

```text
npm run tauri build
        |
        v
beforeBuildCommand: npm run build
        |
        v
tsc verifica os tipos
        |
        v
Vite gera os arquivos em dist/
        |
        v
Tauri empacota dist/ em um executavel
        |
        v
Geracao de pacote nativo
```

No Linux, o projeto pode gerar formatos configurados pelo Tauri, como `.AppImage` e `.deb`, dependendo das ferramentas disponiveis no ambiente.

## 13. Comunicacao frontend-backend

Hoje nao existe comunicacao explicita entre React e Rust.

No estado atual:

```text
React -> estado local -> localStorage
```

Para integrar funcionalidades nativas no futuro, o fluxo seria:

```mermaid
sequenceDiagram
    participant React
    participant Tauri
    participant Rust
    React->>Tauri: invoke("nome_do_comando")
    Tauri->>Rust: envia parametros
    Rust->>Tauri: retorna resultado
    Tauri->>React: entrega resposta
```

O Rust ja inclui `serde` e `serde_json`, o que permite transferir estruturas tipadas entre os ambientes.

## 14. Pontos de evolucao

### Persistencia

Substituir o `localStorage` por um banco local, como SQLite, permitiria:

- consultas mais robustas;
- integridade dos dados;
- historico por data;
- migracoes de esquema;
- suporte a grandes volumes de dados.

### Backend Rust

Comandos Tauri podem centralizar operacoes sensiveis ou nativas:

- acesso a arquivos;
- leitura e escrita de banco local;
- notificacoes do sistema;
- agendamento;
- integracao com APIs externas;
- sincronizacao.

### Arquitetura frontend

Em uma versao maior, seria recomendavel separar:

- componentes visuais;
- hooks customizados;
- services de persistencia;
- contexto ou store;
- validacao de dados importados;
- testes de timer, tarefas e notas.

### Qualidade

Melhorias relevantes incluem:

- adicionar testes unitarios;
- adicionar testes de componentes;
- validar dados JSON importados;
- persistir o progresso do timer;
- persistir o numero de sessoes por dia;
- corrigir divergencias entre versoes do package.json e Tauri;
- isolar dados por formato de schema.

## 15. Resumo

O PulseDesk usa Tauri como empacotador nativo e React como camada principal da aplicacao.

A arquitetura atual pode ser resumida assim:

```text
index.html
  -> main.tsx
  -> App.tsx
  -> estado React
  -> localStorage

main.rs
  -> lib.rs
  -> tauri.conf.json
  -> janela nativa
  -> WebView
  -> build do React
```

Esse formato e adequado para um MVP local: possui baixo custo de infraestrutura, inicializacao rapida e distribucao como aplicativo desktop. A principal limitacao atual e que persistencia, regras e estado continuam concentrados no frontend, sem uma camada backend persistente.

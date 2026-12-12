# PulseDesk

Aplicativo desktop leve de planejamento diário, foco (Pomodoro) e anotações rápidas construído com **Tauri + React + TypeScript**.

## Documentação

- [Arquitetura da aplicação](ARCHITECTURE.md)

## Como rodar no Linux

1. Instale as dependências de sistema do Tauri (caso ainda não tenha):
```bash
sudo apt update && sudo apt install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

2. Instale os pacotes Node e inicie o app em modo de desenvolvimento:
```bash
npm install
npm run tauri dev
```

3. Para gerar o executável nativo (`.deb` / `.AppImage`):
```bash
npm run tauri build
```

## Desenvolvimento

```bash
npm run check
npm run test
npm run build
```

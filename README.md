# Economia com História (Mobile)

Aplicação mobile feita com Expo + React Native para consumo e interação com conteúdos educacionais sobre economia e história.

## Visão geral do projeto

O app reúne diferentes experiências em uma única interface:

- **Explorar conteúdos** por tema e autor
- **Quiz** com ranking e histórico
- **Fórum** com tópicos, publicações e comentários
- **Perfil público** de utilizadores
- **Área de escritor** para criar e gerir conteúdos e quizzes
- **Notificações** e **subscrições**

Atualmente, a maior parte da lógica de dados, estado e ecrãs está concentrada em `src/mobile/education-app.tsx`, enquanto as rotas do Expo Router em `src/app` apenas expõem os ecrãs.

## Estrutura do repositório

```text
.
├── assets/                  # Ícones, splash e recursos estáticos
├── scripts/                 # Scripts utilitários (ex.: reset do template)
├── src/
│   ├── app/                 # Rotas file-based do Expo Router
│   │   ├── _layout.tsx      # Layout raiz e providers
│   │   ├── index.tsx        # Home
│   │   ├── conteudo/[id].tsx
│   │   ├── forum.tsx, forum/[id].tsx
│   │   ├── quiz.tsx, quiz/[id].tsx
│   │   ├── perfil.tsx, perfil/[id].tsx
│   │   └── escritor/...     # Fluxos para criadores de conteúdo
│   ├── components/          # Componentes reutilizáveis de UI
│   ├── constants/           # Constantes partilhadas
│   ├── hooks/               # Hooks customizados
│   └── mobile/              # Núcleo da aplicação (estado, API e ecrãs)
│       └── education-app.tsx
├── app.json                 # Configuração do Expo
├── tsconfig.json            # TypeScript (strict + aliases @/*)
└── eslint.config.js         # ESLint com preset Expo
```

## Tecnologias principais

- **Expo** `^54.0.34`
- **React** `19.1.0`
- **React Native** `0.81.5`
- **Expo Router** `~6.0.23` (roteamento baseado em ficheiros)
- **TypeScript** `^5.3.3` com modo `strict`
- **ESLint** com `eslint-config-expo`

Bibliotecas relevantes:

- `react-native-reanimated`
- `react-native-gesture-handler`
- `react-native-webview`
- Pacotes Expo como `expo-image`, `expo-document-picker`, `expo-image-picker`, `expo-glass-effect`, entre outros.

## Como executar localmente

### 1) Instalar dependências

```bash
npm install
```

### 2) Iniciar o ambiente de desenvolvimento

```bash
npm run start
```

Também pode abrir diretamente por plataforma:

```bash
npm run android
npm run ios
npm run web
```

## Scripts disponíveis

- `npm run start` — inicia o Metro/Expo
- `npm run android` — abre no Android
- `npm run ios` — abre no iOS
- `npm run web` — abre no browser
- `npm run lint` — executa lint com Expo
- `npm run reset-project` — recria a estrutura base em `src/app`

## Configuração de API

O projeto utiliza `EXPO_PUBLIC_API_BASE_URL` para apontar para o backend.

Exemplo:

```bash
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080/api
```

Sem esta variável, o app usa um endpoint padrão definido em `src/mobile/education-app.tsx`.

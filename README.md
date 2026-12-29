# Guitarra Master

Site e, depois, apps dos cursos de Alexandre Valladão.

| Pasta | O que é |
| --- | --- |
| `apps/web` | Site, área do aluno e painel (Next.js) |
| `packages/core` | Regras compartilhadas e testes |
| `supabase/migrations` | Banco de dados, em ordem de aplicação |
| `supabase/functions` | Assinaturas e avisos do Mercado Pago |
| `supabase/tests` | Teste das permissões do banco |
| `infra` | Imagem Docker e projeto da VPS |

## Desenvolver

    corepack enable
    pnpm install
    pnpm dev

`pnpm typecheck`, `pnpm lint` e `pnpm test` rodam também no GitHub a cada envio.

## Publicar

Um envio para `novo-site` gera a imagem `ghcr.io/pralves/guitarramaster:<commit>`. O beta roda no projeto Docker
`guitarramaster-beta` (`infra/docker-compose.beta.yml`), com `IMAGE_TAG` apontando para o commit. Para voltar atrás,
use o commit anterior em `IMAGE_TAG`.

Mudanças de banco entram como arquivo novo em `supabase/migrations`. Nunca edite um arquivo já aplicado.
Senhas, tokens e chaves nunca entram no repositório.

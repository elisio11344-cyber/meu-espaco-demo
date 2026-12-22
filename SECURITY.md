# Segurança do FOCO 1.0

## Controles implementados

- Next.js 15.5.31, React 19.3.1 e Zod 4.6.6 com correções de segurança; `npm audit` faz parte da CI.
- Sessões validadas no servidor com `supabase.auth.getUser()`. O middleware melhora a navegação, e o layout autenticado repete a autorização como barreira real.
- Row Level Security em todas as tabelas privadas, sempre limitada a `auth.uid()`.
- Triggers validam que relações entre hábitos, planejamento, contas, transações, períodos, fontes e processos pertencem ao mesmo usuário.
- Senhas novas exigem de 12 a 128 caracteres. Alterações de e-mail e senha exigem a senha atual; uma troca de senha encerra as outras sessões.
- Respostas usam CSP, HSTS, `nosniff`, política de referência, bloqueio de iframe e política de permissões.
- A Edge Function do Gemini valida origem, sessão, tamanho do corpo, esquema Zod e limite por usuário. A chave do Gemini nunca chega ao navegador.
- Nenhuma credencial é versionada. `.env.local`, arquivos locais do Supabase e dados pessoais permanecem ignorados pelo Git.

## Limitações conhecidas da versão 1.0

A interface dos módulos ainda usa armazenamento local por usuário no navegador. O Supabase já possui schema e RLS, mas a sincronização dos CRUDs ainda precisa substituir os adaptadores de `localStorage`. Portanto:

- os registros não são sincronizados entre dispositivos nem incluídos no backup do Postgres;
- quem obtiver acesso ao perfil do navegador poderá ler esses dados;
- limpar o navegador pode apagar os registros sem backup exportado.

Para uso pessoal controlado, exporte os dados regularmente. Antes de abrir o produto para terceiros, priorize a persistência completa no Supabase e testes de isolamento entre duas contas.

## Operação segura

- Habilite confirmação de e-mail, proteção contra senhas vazadas e MFA quando disponível no plano.
- Use SMTP próprio e monitore falhas de entrega.
- Mantenha redirects exatos no Supabase; não use wildcard em produção.
- Revise o Security Advisor, logs de autenticação e dependências em cada release.
- Não compartilhe `service_role`, senha do banco ou chave Gemini. Em caso de exposição, revogue e rotacione imediatamente.

Relatos de falha não devem conter dados reais de usuários, tokens ou chaves. Abra um aviso privado ao mantenedor do repositório com passos mínimos de reprodução.

Referências: [checklist de produção do Supabase](https://supabase.com/docs/guides/security/production-checklist), [segurança de Server Actions no Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions), [release de segurança do Next.js](https://nextjs.org/blog/december-2026-security-release) e [advisory do React Server Components](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3).

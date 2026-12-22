# Publicação do FOCO 1.0 na Hostinger

O FOCO deve ser publicado como **Web App Node.js**, não como site estático. A demonstração do GitHub Pages não executa Server Actions, middleware, rotas de API nem o Supabase Auth.

## 1. Preparação antes da publicação

1. Use a branch `main` deste repositório como fonte de produção.
2. No Supabase, aplique todas as migrations, inclusive `202612210001_security_hardening.sql`:

   ```sh
   supabase link --project-ref SEU_PROJECT_REF
   supabase db push --remote
   ```

3. Faça o deploy da captura inteligente e mantenha a chave Gemini somente nos secrets do Supabase:

   ```sh
   supabase secrets set GEMINI_API_KEY=SUA_CHAVE
   supabase secrets set GEMINI_MODEL=gemini-3.5-flash-lite
   supabase secrets set ALLOWED_ORIGINS=https://seudominio.com,https://www.seudominio.com
   supabase functions deploy quick-capture
   ```

4. Em Supabase > Authentication:

   - mantenha **Confirm email** ativado;
   - defina o Site URL como `https://seudominio.com`;
   - adicione apenas os redirects necessários: `https://seudominio.com/auth/confirm` e, se usar `www`, `https://www.seudominio.com/auth/confirm`;
   - remova wildcards amplos de produção;
   - limite a expiração do OTP a no máximo 3600 segundos;
   - configure SMTP próprio antes de convidar usuários reais;
   - execute o Security Advisor depois de cada migration.

## 2. Criar a aplicação na Hostinger

No hPanel, abra **Websites > Add website/Create website > Web App** e:

1. vincule a conta GitHub e selecione `elisio11344-cyber/meu-espaco-demo`;
2. selecione a branch `main`;
3. escolha o framework Next.js;
4. escolha Node.js 24 (o projeto aceita Node 22 a 24);
5. use `npm ci` para instalar, `npm run build` para compilar e `npm run start` para iniciar;
6. não fixe uma porta: o `next start` respeita a variável `PORT` fornecida pelo provedor;
7. ative o deploy automático após push somente depois de confirmar que o workflow do GitHub está verde.

Variáveis de ambiente necessárias na Hostinger:

```dotenv
NEXT_PUBLIC_AUTH_ENABLED=true
NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICAVEL
NEXT_PUBLIC_SITE_URL=https://seudominio.com
```

Não configure `GEMINI_API_KEY` na Hostinger e nunca use uma `service_role` no frontend. Essas chaves ficam exclusivamente no Supabase.

## 3. Domínio, HTTPS e DNS

1. Associe o domínio à Web App pelo hPanel. Se o domínio estiver registrado na própria Hostinger, a zona DNS normalmente é configurada pelo fluxo; se estiver em outro registrador, copie exatamente os registros mostrados no hPanel.
2. Escolha uma origem canônica (`seudominio.com` ou `www.seudominio.com`) e redirecione a outra para ela.
3. Aguarde o SSL ficar ativo e confirme que HTTP redireciona para HTTPS.
4. Só depois do domínio responder em HTTPS, atualize `NEXT_PUBLIC_SITE_URL`, Site URL/Redirect URLs do Supabase e `ALLOWED_ORIGINS` da Edge Function.

## 4. Validação de produção

Execute este roteiro em janela anônima:

- `https://seudominio.com/api/health` responde `status: ok` e versão `1.0.0`;
- acessar `/dashboard` sem sessão redireciona para `/login`;
- cadastro recebe confirmação no e-mail e o link volta para `/auth/confirm` no domínio correto;
- login, logout, esqueci a senha e troca de senha funcionam;
- após trocar a senha, as outras sessões são encerradas;
- um usuário não enxerga registros de outro usuário;
- o chat aceita somente a origem configurada;
- os cabeçalhos CSP, HSTS, `nosniff` e bloqueio de iframe aparecem nas respostas;
- os logs da Hostinger e do Supabase não contêm tokens ou dados pessoais.

## 5. Atualizações após a versão 1.0

Para cada atualização: crie a alteração, execute lint/testes/build, revise migrations, faça push para `main` e acompanhe o deploy da Hostinger. Migrations devem ser aplicadas antes do código que depende delas. Para mudanças críticas, mantenha uma janela curta de manutenção e um backup do banco.

Documentação oficial consultada: [deploy de Node.js na Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), [opções de Node.js da Hostinger](https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/), [redirect URLs do Supabase Auth](https://supabase.com/docs/guides/auth/redirect-urls) e [checklist de produção do Supabase](https://supabase.com/docs/guides/security/production-checklist).


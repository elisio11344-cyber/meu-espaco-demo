# FOCO 1.0 — Guia simplificado de segurança e publicação

**Objetivo:** explicar o que protege a plataforma hoje, o que ainda precisa ser feito e a ordem correta para publicar o FOCO na Hostinger.

**Resumo executivo:** o código da versão 1.0 passou por lint, 111 testes, build e auditoria automatizada de dependências. As principais barreiras de autenticação, autorização, banco, navegador e integração com Gemini foram reforçadas. O site ainda não está pronto para ser considerado totalmente publicado porque a migration de segurança precisa ser aplicada ao Supabase remoto, a autenticação de produção precisa ser configurada e a Web App precisa ser criada na Hostinger. Além disso, os módulos ainda salvam a maior parte dos dados no navegador; isso limita sincronização e backup.

> Segurança não significa risco zero. O objetivo é reduzir os riscos, criar barreiras em camadas e detectar regressões antes que cheguem à produção.

## 1. Situação atual

| Área | Situação | Significado |
| --- | --- | --- |
| Código da aplicação | Pronto | Lint, testes e build aprovados localmente e no GitHub Actions. |
| Autenticação | Implementada | Cadastro, confirmação, login, logout, recuperação e troca de senha estão no código. |
| Banco local do projeto | Pronto | Schema, RLS e migration adicional de segurança estão versionados. |
| Banco Supabase remoto | Ação pendente | A migration `202612210001_security_hardening.sql` ainda precisa ser enviada ao projeto remoto. |
| Hostinger e domínio | Ação pendente | A Web App, variáveis, domínio e HTTPS ainda precisam ser configurados. |
| Persistência dos módulos | Limitada | Grande parte dos dados funcionais ainda fica em `localStorage`, sem sincronização entre dispositivos. |

## 2. Proteções implementadas, explicadas de forma simples

### 2.1 Autenticação e sessão

**Qual era o risco:** confiar somente no navegador ou no middleware poderia permitir que uma rota fosse exibida sem que o servidor confirmasse quem é o usuário.

**O que foi feito:** as áreas privadas validam a sessão com `supabase.auth.getUser()` no servidor. O middleware faz o redirecionamento inicial e o layout autenticado repete a verificação. A API de câmbio também valida o usuário antes de responder.

**Por que isso ajuda:** mesmo que alguém tente chamar uma página ou API diretamente, o servidor exige uma sessão válida.

**Como testar:** abrir `/dashboard` em uma janela anônima deve redirecionar para `/login`. Depois do logout, tentar voltar à página privada não deve mostrar os dados.

### 2.2 Senhas, troca de e-mail e recuperação

**Qual era o risco:** uma sessão deixada aberta poderia ser usada para trocar o e-mail ou a senha sem confirmar a identidade novamente.

**O que foi feito:** novas senhas exigem entre 12 e 128 caracteres. Troca de e-mail e troca de senha pedem a senha atual. Depois da troca de senha, as outras sessões são encerradas. A recuperação valida o link e encerra as sessões ao concluir a redefinição.

**Por que isso ajuda:** reduz o impacto de uma sessão esquecida em outro computador e dificulta a tomada da conta.

**Como testar:** entrar em dois navegadores, alterar a senha em um deles e confirmar que o outro precisa entrar novamente.

### 2.3 Redirecionamentos de autenticação

**Qual era o risco:** um parâmetro de retorno malicioso poderia tentar mandar o usuário para um site externo depois do login.

**O que foi feito:** o destino após o login aceita somente caminhos internos seguros. A URL pública de produção precisa ser explícita; a aplicação falha de forma segura quando `NEXT_PUBLIC_SITE_URL` não está corretamente configurada.

**Por que isso ajuda:** bloqueia redirecionamentos abertos usados em phishing.

### 2.4 Isolamento de dados com RLS

**Qual era o risco:** um usuário alterar um identificador e acessar ou relacionar dados de outra conta.

**O que foi feito:** as tabelas privadas têm Row Level Security, usando `auth.uid()` para limitar cada linha ao proprietário. A migration adicional valida também que hábitos, planejamentos, períodos, fontes, transações e processos relacionados pertencem ao mesmo usuário. O papel anônimo perde acesso direto às tabelas privadas.

**Por que isso ajuda:** a proteção está no banco, não apenas na interface. Mesmo uma requisição manual deve continuar limitada à conta autenticada.

**Atenção:** essa proteção adicional só valerá no Supabase remoto depois de executar a migration pendente.

### 2.5 Funções internas do banco

**Qual era o risco:** funções criadas para triggers poderiam ficar chamáveis diretamente pelos papéis da API.

**O que foi feito:** o direito de executar essas funções foi removido de `public`, `anon` e `authenticated`. Elas continuam funcionando internamente por meio dos triggers.

**Por que isso ajuda:** reduz a superfície de ataque do banco.

### 2.6 Validação de dados

**Qual era o risco:** textos muito grandes, e-mails inválidos ou objetos inesperados chegarem às ações do servidor e à inteligência artificial.

**O que foi feito:** formulários e comandos são validados com Zod. E-mails são normalizados, senhas têm limites e o corpo enviado ao chat tem tamanho máximo.

**Por que isso ajuda:** dados inválidos são rejeitados antes de chegar às operações importantes.

### 2.7 Cabeçalhos de proteção do navegador

**Qual era o risco:** o site ser colocado dentro de outro site, carregar conteúdo inesperado ou permitir comportamentos desnecessários do navegador.

**O que foi feito:** foram configurados CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, política de referência, política de permissões e isolamento da janela.

**Em linguagem simples:**

- **CSP:** limita de onde scripts, fontes, imagens e conexões podem vir.
- **HSTS:** obriga o navegador a usar HTTPS depois do primeiro acesso seguro.
- **DENY para frames:** impede que outro site embuta o FOCO para enganar o usuário.
- **nosniff:** impede o navegador de adivinhar tipos de arquivo perigosamente.
- **Permissions Policy:** desativa câmera e localização; o microfone fica disponível somente para a função de voz do próprio site.

### 2.8 Chat com Gemini

**Qual era o risco:** expor a chave do Gemini no navegador, permitir chamadas sem login ou aceitar requisições vindas de qualquer site.

**O que foi feito:** a chave fica nos secrets da Edge Function do Supabase. A função verifica origem, token do usuário, formato do comando, tamanho da requisição e limite por usuário. Se o controle de limite falhar, a função bloqueia a chamada em vez de liberar sem proteção.

**Por que isso ajuda:** protege a chave, reduz abuso e evita custos inesperados.

### 2.9 Segredos e variáveis de ambiente

**Qual era o risco:** publicar chaves privadas no GitHub ou colocar uma chave administrativa no frontend.

**O que foi feito:** `.env.local`, arquivos locais do Supabase e credenciais ficam ignorados pelo Git. Somente a chave publicável do Supabase pode usar o prefixo `NEXT_PUBLIC_`. `service_role`, senha do banco e `GEMINI_API_KEY` nunca devem ir para o navegador.

### 2.10 Dependências, testes e GitHub Actions

**Qual era o risco:** uma atualização introduzir falhas de lint, regressões, falha de build ou dependência vulnerável.

**O que foi feito:** cada push e pull request executa `npm ci`, `npm audit --audit-level=high`, lint, testes e build com Node.js 24. A versão atual passou em 17 arquivos e 111 testes.

**Por que isso ajuda:** uma alteração que falhe nesses controles aparece antes da publicação automática.

## 3. Limitações que ainda existem

### 3.1 Dados dos módulos no navegador

Há uma separação importante entre **ter login** e **ter os dados sincronizados**. Hoje, grande parte das informações de hábitos, notas, metas, finanças e planejamentos ainda é armazenada no navegador por meio de `localStorage`.

Consequências:

- os dados não aparecem automaticamente em outro dispositivo;
- limpar os dados do navegador pode apagar registros;
- esses registros não entram no backup do Postgres;
- alguém com acesso ao perfil local do navegador pode ler esses dados.

**Recomendação:** a versão 1.0 pode ser usada de forma pessoal e controlada, com exportações regulares. Antes de abrir para clientes, substituir os adaptadores de `localStorage` por operações CRUD no Supabase e testar o isolamento usando duas contas diferentes.

### 3.2 Nenhuma auditoria garante risco zero

Os controles atuais reduzem riscos conhecidos, mas a segurança depende também da configuração do Supabase, Hostinger, domínio, SMTP, senhas administrativas e atualizações futuras. Logs e alertas precisam ser acompanhados após a publicação.

## 4. O que fazer agora para publicar

Execute as etapas abaixo na ordem. Não pule a aplicação das migrations nem a configuração do domínio no Supabase.

### Etapa 1 — Aplicar o banco no Supabase remoto

No terminal, dentro do projeto:

```sh
npx supabase@latest login
npx supabase@latest link --project-ref astnuzcnuifserlvxxid
npx supabase@latest db push --remote
```

Depois, abra o **Security Advisor** do Supabase e verifique se não há alertas críticos. A migration que precisa aparecer no histórico é `202612210001_security_hardening.sql`.

### Etapa 2 — Configurar autenticação de produção

Em Supabase > Authentication:

1. manter **Confirm email** ativado;
2. usar OTP com expiração de no máximo 3600 segundos;
3. configurar SMTP próprio para entrega confiável de e-mails;
4. ativar proteção contra senhas comprometidas e MFA quando o plano permitir;
5. inicialmente usar a URL temporária HTTPS da Hostinger; depois substituir pelo domínio final;
6. manter apenas URLs exatas, sem wildcard amplo.

URLs finais esperadas:

```text
Site URL: https://seudominio.com
Redirect URL: https://seudominio.com/auth/confirm
```

Se `www` também for aceito, adicione a URL correspondente e redirecione uma das versões para a outra.

### Etapa 3 — Publicar a função do Gemini

```sh
npx supabase@latest secrets set GEMINI_API_KEY=SUA_CHAVE
npx supabase@latest secrets set GEMINI_MODEL=gemini-3.5-flash-lite
npx supabase@latest secrets set ALLOWED_ORIGINS=https://seudominio.com,https://www.seudominio.com
npx supabase@latest functions deploy quick-capture
```

Não colocar a chave Gemini na Hostinger nem em uma variável `NEXT_PUBLIC_`.

### Etapa 4 — Criar a Web App na Hostinger

No hPanel:

1. abrir **Websites > Add website/Create website > Web App**;
2. conectar o GitHub;
3. selecionar `elisio11344-cyber/meu-espaco-demo`;
4. selecionar a branch `main`;
5. escolher Next.js e Node.js 24;
6. configurar instalação com `npm ci`;
7. configurar build com `npm run build`;
8. configurar inicialização com `npm run start`;
9. não definir uma porta fixa; a Hostinger fornecerá `PORT`.

O FOCO precisa ser uma **Web App Node.js**. GitHub Pages é somente uma demonstração estática e não executa autenticação, middleware, Server Actions ou APIs do Next.js.

### Etapa 5 — Cadastrar variáveis na Hostinger

```dotenv
NEXT_PUBLIC_AUTH_ENABLED=true
NEXT_PUBLIC_SUPABASE_URL=https://astnuzcnuifserlvxxid.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICAVEL
NEXT_PUBLIC_SITE_URL=https://seudominio.com
```

Regras:

- copiar a chave **publishable/anon** correta do Supabase;
- nunca usar `service_role`;
- não colocar aspas extras;
- não adicionar `GEMINI_API_KEY` na Hostinger;
- fazer novo deploy depois de alterar variáveis.

### Etapa 6 — Configurar domínio e HTTPS

1. associar o domínio à Web App;
2. copiar os registros DNS indicados pela Hostinger, se necessário;
3. escolher `seudominio.com` ou `www.seudominio.com` como endereço principal;
4. redirecionar a outra versão para a principal;
5. aguardar o certificado SSL ficar ativo;
6. confirmar que `http://` redireciona para `https://`;
7. atualizar `NEXT_PUBLIC_SITE_URL`, Site URL, Redirect URLs e `ALLOWED_ORIGINS` com o endereço final.

### Etapa 7 — Validar antes de usar

Faça os testes em janela anônima:

- [ ] `/api/health` responde `status: ok` e versão `1.0.0`;
- [ ] `/dashboard` sem sessão redireciona para `/login`;
- [ ] um cadastro novo recebe o e-mail de confirmação;
- [ ] o link de confirmação volta para o domínio, não para `localhost`;
- [ ] login e logout funcionam;
- [ ] “Esqueci minha senha” envia o e-mail e permite definir uma nova senha;
- [ ] alterar a senha encerra outra sessão aberta;
- [ ] duas contas não conseguem ler dados uma da outra no Supabase;
- [ ] o chat funciona no domínio e rejeita origem não cadastrada;
- [ ] entrada por voz pede permissão de microfone somente quando usada;
- [ ] os logs não mostram tokens, senhas, chaves ou conteúdo pessoal;
- [ ] GitHub Actions está verde no commit publicado.

### Etapa 8 — Ativar publicação automática

Somente depois do primeiro deploy validado, ative o deploy automático da branch `main`. O fluxo recomendado passa a ser:

1. fazer a alteração;
2. executar lint, testes e build;
3. revisar migrations;
4. enviar ao GitHub;
5. aguardar o GitHub Actions ficar verde;
6. acompanhar o deploy na Hostinger;
7. testar `/api/health` e a função alterada.

## 5. Checklist de liberação

### Bloqueadores antes do primeiro uso pelo domínio

- [ ] Login do Supabase CLI concluído.
- [ ] Todas as migrations aplicadas ao projeto remoto.
- [ ] Security Advisor sem alerta crítico não analisado.
- [ ] Web App Node.js criada na Hostinger.
- [ ] Variáveis de produção cadastradas.
- [ ] Domínio e HTTPS ativos.
- [ ] Site URL e redirects do Supabase apontando para o domínio.
- [ ] SMTP configurado e e-mail real testado.
- [ ] Edge Function do Gemini publicada com origens exatas.
- [ ] Roteiro de validação executado em janela anônima.

### Antes de abrir para clientes externos

- [ ] Migrar hábitos, notas, metas, finanças e planejamentos de `localStorage` para Supabase.
- [ ] Criar testes automatizados de isolamento entre duas contas.
- [ ] Definir política de backup, retenção e restauração.
- [ ] Definir canal privado para relatos de segurança.
- [ ] Definir rotina de revisão de logs e dependências.
- [ ] Publicar política de privacidade e termos adequados ao público e países atendidos.

## 6. O que nunca fazer

- Não enviar `.env.local` ao GitHub.
- Não colocar `service_role`, senha do banco ou chave Gemini no frontend.
- Não usar wildcard amplo nas URLs de produção do Supabase.
- Não desativar RLS para resolver rapidamente um erro de acesso.
- Não editar uma migration antiga já aplicada; criar uma nova migration.
- Não enviar token, senha ou dados pessoais em prints, issues ou logs públicos.
- Não ativar deploy automático antes de confirmar que o primeiro deploy está correto.

## 7. Se uma chave ou conta for comprometida

1. revogar e gerar novamente a chave exposta;
2. encerrar sessões afetadas;
3. alterar senhas administrativas;
4. revisar logs do Supabase, Hostinger, GitHub e Gemini;
5. corrigir a origem da exposição antes de publicar outra chave;
6. verificar se dados foram acessados ou alterados;
7. documentar o incidente sem copiar dados pessoais para locais públicos.

## 8. Referências oficiais

- [Checklist de produção do Supabase](https://supabase.com/docs/guides/security/production-checklist)
- [URLs de redirecionamento do Supabase Auth](https://supabase.com/docs/guides/auth/redirect-urls)
- [Deploy de aplicações Node.js na Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/)
- [Opções de Node.js na Hostinger](https://www.hostinger.com/support/node-js-hosting-options-at-hostinger/)
- [Segurança de Server Components e Server Actions no Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions)
- [Política de suporte do Next.js](https://nextjs.org/support-policy)
- [Aviso de segurança do React Server Components](https://github.com/react/react/security/advisories/GHSA-xqc2-xf4c-x3h3)

**Versão do documento:** 1.0 — alinhada ao commit `58b2b31e23b85f82b89f7752bf1f74cb60589311`.

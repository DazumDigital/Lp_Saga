# Meta Pixel e aviso de cookies

Pixel **1452823256403698**, SDK oficial `https://connect.facebook.net/en_US/fbevents.js` e evento padrão `fbq('track', 'PageView')`.

## Política aprovada em 04/12/2026

O responsável confirmou a mudança de opt-in para **opt-out**, conforme o briefing:

- Somente `www.sagaeloquencia.com` pode carregar o SDK ou enviar eventos.
- Sem escolha salva: o SDK carrega assincronamente e envia um PageView; o aviso permanece visível.
- **Aceitar** salva `granted` e fecha o aviso. O PageView já enviado não é duplicado.
- **Recusar** salva `denied`, chama `fbq('consent', 'revoke')` se o SDK/fila já existe, interrompe novos eventos e remove `_fbp`/`_fbc` acessíveis na origem.
- Uma recusa salva é lida antes de carregar o SDK. No próximo acesso recusado, nenhum SDK, inicialização ou PageView é enviado.
- A fila começa revogada; a escolha é relida no carregamento do SDK. Uma recusa durante o download impede inicialização e eventos atrasados.
- Reaceitar na mesma visualização não repete PageView. Uma nova URL/visualização permitida recebe um evento.
- Localhost, domínio sem `www`, previews da Vercel e outros hosts ficam sem rastreamento, inclusive após Aceitar.
- Não há `noscript` de rastreamento nem eventos automáticos de compra, lead ou checkout na LP.

Texto aprovado para o aviso: “Já utilizamos cookies e informações de navegação para melhorar sua experiência e medir o desempenho dos nossos anúncios.” Existem somente **Aceitar** e **Recusar**. O controle **Preferências de cookies** no rodapé reabre o mesmo aviso. A barra fixa mobile fica oculta enquanto o aviso está aberto.

## Persistência e compatibilidade

A chave real foi preservada: **`saga:cookie-consent:v1`**. Não usar a chave `cookie-consent` do exemplo genérico.

```json
{ "version": 1, "marketing": "denied" }
```

As escolhas anteriores continuam válidas. Registros inválidos ou removidos são ausência de escolha: exibem o aviso e seguem o opt-out aprovado. Se o armazenamento estiver bloqueado, a escolha vale no documento atual. Alterações em outra aba da mesma origem são sincronizadas por `storage`. A preferência da LP não é automaticamente transferida para a Kiwify, que é outra origem.

## Implementação e verificação

- `src/lib/meta-pixel.ts`: fila, inicialização única, consentimento, cancelamento e PageView por visualização.
- `src/lib/meta-pixel-config.ts`: host permitido, sem exceção para testes ou preview.
- `src/lib/cookie-consent.ts`: chave e formato preservados.
- `src/components/meta-pixel.tsx`: App Router, dentro de Suspense.
- `src/components/cookie-notice.tsx`: aviso compacto e acessível.

Os testes de Pixel e cookies simulam a origem oficial **servindo o build local**; nenhuma requisição da página de teste é encaminhada à produção e o SDK é interceptado. Isso testa o domínio sem abrir exceções no código.

Para homologar a versão publicada, usar aba anônima no domínio oficial:

1. Antes da escolha, conferir um `fbevents.js`, o ID correto e um PageView no Meta Pixel Helper.
2. Aceitar: não deve haver outro PageView da mesma visualização.
3. Recusar, navegar e recarregar: não deve haver novos eventos. Após recarregar, o SDK permanece bloqueado.
4. Reabrir Preferências e aceitar: verificar retomada sem duplicação da mesma visualização.
5. No Gerenciador de Eventos, validar o PageView como evento padrão.

Os testes provam a implementação; a recepção real pela Meta deve ser verificada após a publicação autorizada.

## Kiwify e API de Conversões

A CAPI do checkout deve ser configurada **na Kiwify**. Não colocar token no React, em variáveis `NEXT_PUBLIC_*`, no repositório, em capturas ou nesta documentação. Não implementar Purchase na LP para compensar o checkout.

A consulta autorizada de 04/12/2026 encontrou o Pixel ativo e registro recente de evento de servidor, mas não retornou Purchase de servidor nos últimos sete dias. Isso não identifica a origem desse evento nem comprova a CAPI do produto. O painel da Kiwify exigiu login na sessão disponível; a configuração não foi alterada.

Após autenticar no produto correto:

1. Conferir Produto → Configurações → Pixels → Facebook e o ID **1452823256403698**.
2. Conferir token/integração de servidor existente antes de criar ou substituir credenciais.
3. Se necessário, o responsável deve gerar o token no Gerenciador de Eventos e salvá-lo diretamente no campo CAPI da Kiwify.
4. Validar a garantia de sete dias e os pagamentos confirmados.
5. Realizar compra de teste autorizada e conferir Purchase com origem Servidor, incluindo deduplicação quando também houver evento do navegador.

Não foi efetuada compra, gerado token ou modificada configuração de conta nesta implementação.

## Referências oficiais

- [Eventos padrão e personalizados](https://developers.facebook.com/documentation/meta-pixel/implementation/conversion-tracking/).
- [Consentimento da Meta](https://developers.facebook.com/documentation/meta-pixel/implementation/gdpr/).
- [Preload de imagens no Next.js](https://nextjs.org/docs/app/api-reference/components/image#preload).

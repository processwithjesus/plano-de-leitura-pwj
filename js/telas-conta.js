import { atual } from './conta.js';
import { ic } from './icones.js';
import { esc } from './telas.js';
import * as lembrete from './lembrete.js';
import { ler as meta } from './metas.js';

const campoEmail = (valor = '') => `<label class="campo"><span>E-mail</span><input name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" required value="${esc(valor)}"></label>`;
const campoSenha = (rotulo, auto, dica = '') => `<div class="campo"><label for="senha">${rotulo}</label>
  <div class="senha"><input id="senha" name="senha" type="password" autocomplete="${auto}" ${auto === 'new-password' ? 'minlength="8"' : ''} required ${dica ? 'aria-describedby="dica"' : ''}><button type="button" data-olho aria-pressed="false">Mostrar</button></div>
  ${dica ? `<small id="dica">${dica}</small>` : ''}</div>`;
const erro = '<p class="erro" role="alert" hidden></p>';
const botao = (texto) => `<button class="botao" type="submit">${texto} ${ic.seta}</button>`;
const quadro = (titulo, apoio, corpo) => `<section class="cartao quadro"><div class="conta"><h1>${titulo}</h1>${apoio ? `<p class="apoio">${apoio}</p>` : ''}${corpo}</div></section>`;

const LINKS = {
  confirmar: ['email', 'Confirme sua conta', 'Falta só tocar no botão para ativar sua conta.', 'Confirmar minha conta'],
  redefinir: ['recovery', 'Crie uma nova senha', 'Toque no botão para continuar e escolher outra senha.', 'Continuar'],
};
export function telaConta(qual, codigo) {
  const c = atual();
  if (LINKS[qual] && /^[\w-]{10,200}$/.test(codigo ?? '')) {
    const [tipo, titulo, apoio, acao] = LINKS[qual];
    return quadro(titulo, apoio, `<form data-form="confirmar" data-tipo="${tipo}" data-codigo="${codigo}">${erro}${botao(acao)}</form>`);
  }
  if (qual === 'vencido' || LINKS[qual]) return telaVencido();
  if (qual === 'nova-senha' && c) return quadro('Escolha uma nova senha', `Para a conta ${esc(c.email)}.`,
    `<form data-form="nova-senha">${campoSenha('Nova senha', 'new-password', 'Pelo menos 8 caracteres.')}${erro}${botao('Salvar senha')}</form>`);
  if (c && !c.expirada) return telaMinhaConta(c, qual === 'excluir');
  if (qual === 'senha') return quadro('Esqueci a senha', 'Enviamos um link para você escolher outra.',
    `<form data-form="senha">${campoEmail(c?.email)}${erro}${botao('Enviar link')}</form><p class="troca"><a href="#/conta/entrar">Voltar para o login</a></p>`);
  if (qual === 'criar') return quadro('Criar conta', 'Seu progresso guardado e igual no celular e no computador.',
    `<form data-form="criar">${campoEmail()}${campoSenha('Senha', 'new-password', 'Pelo menos 8 caracteres.')}
      <label class="aceite"><input type="checkbox" name="aceite" required><span>Concordo que o app guarde meu <span class="junto">e-mail</span> e as leituras que eu marcar. <a href="#/sobre">Como usamos seus dados</a></span></label>
      ${erro}${botao('Criar conta')}</form><p class="troca">Já tem conta? <a href="#/conta/entrar">Entrar</a></p>`);
  return quadro('Entrar', c?.expirada ? 'Sua sessão terminou. Entre de novo para continuar sincronizando; nada do que você marcou se perdeu.' : 'Continue a leitura de onde parou, em qualquer aparelho.',
    `<form data-form="entrar">${campoEmail(c?.email)}${campoSenha('Senha', 'current-password')}${erro}${botao('Entrar')}</form>
    <p class="troca"><a href="#/conta/senha">Esqueci a senha</a></p><p class="troca">Ainda não tem conta? <a href="#/conta/criar">Criar conta</a></p>`);
}

function telaLembrete() {
  const s = lembrete.situacao();
  const horario = `<label class="campo"><span>Horário</span><input type="time" name="hora" value="${lembrete.hora()}" required></label>`;
  const corpo = {
    instalar: '<p>No iPhone e no iPad, o lembrete funciona com o app instalado. No Safari, toque em Compartilhar e em “Adicionar à Tela de Início”. Depois abra o app por lá e volte aqui.</p>',
    semapoio: '<p>Este navegador não recebe notificações. Tente pelo Chrome, Edge ou Safari atualizado.</p>',
    bloqueado: '<p>As notificações deste app estão bloqueadas. Libere nos ajustes do aparelho ou do navegador e abra o app de novo.</p>',
    desligado: `<p>Uma notificação por dia com as leituras. Se você já tiver lido, ela não aparece.</p>${horario}<button class="botao" type="button" data-lembrete="ligar">Ligar lembrete</button>`,
    ligado: `<p>Ligado neste aparelho, de 4 de janeiro a 31 de dezembro. Nos dias em que você já tiver lido, ele não aparece.</p>${horario}<div class="acoes"><button class="botao claro" type="button" data-lembrete="testar">Enviar um teste</button><button class="texto" type="button" data-lembrete="desligar">Desligar</button></div>`,
  }[s];
  return `<section class="lembrete"><h2>Lembrete diário</h2>${corpo}</section>`;
}

const SITUACAO = {
  sincronizado: ['Tudo sincronizado', 'Seu progresso está igual em todos os aparelhos em que você entrar.'],
  sincronizando: ['Sincronizando', 'Enviando e buscando suas marcações.'],
  semconexao: ['Sem conexão', 'Pode continuar lendo e marcando. O app envia quando a internet voltar.'],
  erro: ['Não foi possível sincronizar', 'Suas marcações estão guardadas neste aparelho. Tente de novo daqui a pouco.'],
};
function telaMinhaConta(c, excluindo) {
  const [t, d] = SITUACAO[c.situacao];
  const n = c.pendentes;
  if (excluindo) return quadro('Excluir a conta?', `Isso apaga ${esc(c.email)} e todo o progresso, os marca-textos e as reflexões, em todos os aparelhos. Não dá para desfazer.`,
    `<form data-form="excluir">${erro}<div class="acoes"><button class="botao perigo" type="submit">Excluir minha conta</button><a class="botao claro" href="#/conta">Manter a conta</a></div></form>`);
  return quadro('Sua conta', esc(c.email), `<div class="sincronia ${c.situacao}"><p><strong>${t}</strong> ${d}${n && c.situacao !== 'sincronizando' ? ` ${n === 1 ? 'Falta enviar 1 marcação.' : `Faltam enviar ${n} marcações.`}` : ''}</p>
      ${c.situacao === 'erro' || c.situacao === 'semconexao' ? '<button class="botao claro" type="button" data-sincronizar>Tentar agora</button>' : ''}</div>
    ${telaLembrete()}
    <section class="lembrete"><h2>Meta de leitura</h2><p>${meta().min ? `${meta().min} minutos por dia, em todos os seus aparelhos.` : 'Escolha quanto tempo você quer ler por dia.'}</p><a class="botao claro" href="#/meta">${meta().min ? 'Mudar meta' : 'Escolher meta'}</a></section>
    <div class="acoes"><button class="botao claro" type="button" data-sair>Sair</button><a class="botao claro" href="#/conta/nova-senha">Trocar senha</a></div>
    <p class="troca"><a href="#/conta/excluir">Excluir minha conta</a></p>`);
}
const telaVencido = () => quadro('Este link não vale mais', 'Ele venceu ou já foi usado. Sua conta pode já estar confirmada, então tente entrar primeiro.',
  `<p><a class="botao" href="#/conta/entrar">Entrar com minha senha ${ic.seta}</a></p>
  <form data-form="reenviar"><h2>Ainda não conseguiu entrar?</h2>${campoEmail()}${erro}<button class="botao claro" type="submit">Enviar outro e-mail</button></form>
  <p class="troca">Era para trocar a senha? <a href="#/conta/senha">Pedir outro link</a></p>`);
export const telaConfirme = (email, denovo) => quadro('Confirme seu e-mail', denovo ? `Se a conta de ${esc(email)} ainda não estava confirmada, enviamos outro e-mail. Use só o mais recente: os anteriores não valem mais.` : `Enviamos uma mensagem para ${esc(email)}. Abra e toque no botão para ativar a conta.`,
  `<p>Não chegou? Procure no spam e marque como “Não é spam”. Se você já confirmou ou já tinha uma conta, entre com sua senha.</p>
  <form data-form="reenviar"><input type="hidden" name="email" value="${esc(email)}">${erro}<button class="botao claro" type="submit">Enviar de novo</button></form>
  <p class="troca"><a href="#/conta/entrar">Ir para o login</a></p>`);
export const telaLinkEnviado = (email) => quadro('Olhe seu e-mail', `Se existir uma conta com ${esc(email)}, o link para trocar a senha chega em alguns minutos.`,
  '<p>Não chegou? Procure no spam e marque como “Não é spam”. Se pedir outro, use só o link mais recente.</p><p class="troca"><a href="#/conta/entrar">Voltar para o login</a></p>');

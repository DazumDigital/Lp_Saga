export const course = {
  name: "O Guia Definitivo de Pronúncia Básica em Inglês",
  instructor: "Leonardo Hermes",
  price: "R$ 47,90",
  checkout: "https://pay.kiwify.com.br/9AVIr7g",
  instagram: "https://www.instagram.com/teacherleohermes/",
  whatsapp:
    "https://api.whatsapp.com/send/?phone=5547988315587&text&type=phone_number&app_absent=0",
  email: "mailto:leonardo@sagaeloquencia.com",
} as const;

export const offer = {
  cta: "Quero a aula por R$ 47,90",
  // Prazo, meios de pagamento e exemplos confirmados pelo responsável em 04/12/2026.
  guaranteeDays: 7 as number | null,
  paymentMethods: ["Cartão", "PIX"],
} as const;

export type CourseVideo =
  | { kind: "file"; src: string; captions: string; aspectRatio: "1:1" | "9:16" }
  | { kind: "embed"; src: string; title: string; aspectRatio: "1:1" | "9:16" };

// A capa aprovada permanece visível até a entrega do vídeo final.
export const courseVideo: CourseVideo | null = null;

export type Testimonial =
  | { kind: "text"; name: string; text: string; photo?: string }
  | { kind: "image"; src: string; alt: string; width: number; height: number };

// Somente depoimentos reais e autorizados. A seção fica oculta enquanto vazia.
export const testimonials: Testimonial[] = [];

// Substituição da arte: atualizar este objeto após salvar o WebP final em public/images/.
export const courseCover = {
  src: "/images/capa-curso-saga-in-english.webp",
  width: 1200,
  height: 1200,
  alt: "Capa de O Guia Definitivo de Pronúncia Básica em Inglês, com Leonardo Hermes",
} as const;

// Foto original fornecida pelo cliente; o foco à direita preserva rosto e mãos.
export const instructorPhoto = {
  src: "/images/leo-apresentando.png",
  objectPosition: "100% 50%",
} as const;

export const topics = [
  {
    id: "consoantes-finais",
    title: "Termine as palavras com mais clareza.",
    description:
      "Entenda como pronunciar o final de palavras com T, D, P e K, sem depender apenas da leitura.",
    example: 'hot dog não é "rótchi dógui"',
  },
  {
    id: "sons-lmn",
    title: "Dê atenção aos sons que parecem familiares.",
    description:
      "Conheça os sons de L, M e N em inglês e observe o que muda na hora de falar.",
    example: "people, time, fun sem som de vogal no fim",
  },
  {
    id: "consoante-e",
    title: "Não deixe a escrita confundir sua fala.",
    description:
      "Descubra como o E final influencia a pronúncia de palavras como like e type.",
    example: 'like não é "lai-ki", type não é "tai-pi"',
  },
  {
    id: "som-th",
    title: "Entenda um som que costuma gerar dúvida.",
    description:
      "Conheça o som de TH e saiba no que prestar atenção ao pronunciá-lo.",
    example: 'think não é "tink"',
  },
  {
    id: "r-inicial",
    title: "Comece as palavras com mais segurança.",
    description:
      "Veja como pronunciar o R no início das palavras em inglês, uma dúvida comum entre brasileiros.",
    example: 'red não é "héd"',
  },
  {
    id: "i-ee-ea",
    title: "Perceba diferenças que passam despercebidas.",
    description:
      "Aprenda a distinguir os sons de I, EE e EA, mesmo quando a escrita parece semelhante.",
    example: "ship × sheep",
  },
] as const;

export const questions = [
  {
    question: "Como é o formato do curso?",
    answer:
      "O curso é online e gravado, organizado em uma aula única de aproximadamente 30 minutos. Leonardo Hermes apresenta os 6 pontos de pronúncia listados nesta página. É voltado a quem já estuda ou estudou inglês e ainda tem dúvidas de pronúncia.",
  },
  {
    question: "Como acesso a aula depois da compra?",
    answer:
      "Após a confirmação da compra, o conteúdo é disponibilizado na área de membros da Kiwify. O valor de R$ 47,90 é um pagamento único, sem assinatura.",
  },
  ...(offer.guaranteeDays === null
    ? []
    : [{ question: "Posso pedir reembolso?", answer: `Sim, em até ${offer.guaranteeDays} dias após a compra.` }]),
  {
    question: "Quais as formas de pagamento?",
    answer: "Cartão e PIX estão disponíveis no checkout da Kiwify.",
  },
  {
    question: "Como recebo o acesso?",
    answer: "Por e-mail, logo após a confirmação do pagamento, na área de membros da Kiwify.",
  },
  {
    question: "Serve para iniciante?",
    answer: "A aula é para quem já estudou inglês e quer melhorar a pronúncia.",
  },
  {
    question: "E se o acesso não chegar?",
    answer: "Fale pelo WhatsApp disponível no rodapé desta página.",
  },
] as const;

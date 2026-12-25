// El segundo campo es el porcentaje publicado para cada opción.
const malosHabitos = {
  entidad: 'YouGov',
  url: 'https://docs.cdn.yougov.com/geb40t643d/poll_Bad_habits_September_28_October_10_2022.pdf',
  detalle: 'EE. UU., 2022. Estudio de 2.000 adultos. Selección temática de la pregunta 1. Cada cifra indica quién había querido cambiar ese hábito.'
}

export const manias = [
  {
    pregunta: '¿Qué manía corporal ha querido quitarse la gente alguna vez?',
    fuente: malosHabitos,
    respuestas: [
      ['Morderse las uñas', 32, 'morderme las uñas', 'comerse las uñas', 'comerme las uñas', 'morder uñas', 'uñas'],
      ['Rechinar los dientes', 30, 'bruxismo', 'apretar los dientes', 'crujir los dientes', 'rechinar dientes'],
      ['Tirarse pedos', 27, 'pedos', 'pedo', 'echarse pedos', 'tirarme pedos', 'tirarse un pedo', 'gases', 'flatulencias'],
      ['Hurgarse la nariz', 26, 'sacarse mocos', 'hurgarse en la nariz', 'meterse el dedo en la nariz', 'mocos', 'sacarse los mocos', 'hurgarse los mocos'],
      ['Crujirse los dedos', 24, 'crujirse los nudillos', 'tronarse los dedos', 'crujir los dedos', 'chascar los dedos', 'nudillos'],
      ['Eructar', 20, 'eructos', 'eructo', 'echar eructos', 'tirarse eructos']
    ]
  },
  {
    pregunta: 'Si no es para usar el váter, ¿para qué entra la gente a menudo en un baño público?',
    fuente: {
      entidad: 'YouGov',
      url: 'https://docs.cdn.yougov.com/akdzqjv8su/results_Bathroom_Experiences.pdf#page=4',
      detalle: 'EE. UU., 2022. 1.000 adultos. Seis motivos con más respuestas «a menudo» en la pregunta 16.'
    },
    respuestas: [
      ['Lavarse las manos', 59, 'lavarme las manos', 'lavar las manos', 'lavarse', 'manos', 'lavar manos'],
      ['Mirarse al espejo', 19, 'espejo', 'mirarse en el espejo', 'arreglarse', 'peinarse', 'maquillarse', 'retocarse', 'retocarse el maquillaje'],
      ['Estar a solas', 13, 'estar solo', 'estar sola', 'tranquilidad', 'estar tranquilo', 'paz', 'soledad', 'estar en paz', 'desconectar'],
      ['Escapar de un apuro', 12, 'escapar', 'huir', 'esconderse', 'evitar a alguien', 'salir de una situación incómoda', 'evitar una situación incómoda', 'escapar de una situación incómoda'],
      ['Hablar en privado', 8, 'hablar con amigos', 'hablar con amigas', 'charlar', 'hablar', 'cotillear', 'chismear'],
      ['Consumir drogas', 7, 'drogarse', 'drogas', 'tomar drogas']
    ]
  },
  {
    pregunta: '¿Qué hace ese espectador de cine al que todos quieren mandar a casa?',
    fuente: {
      entidad: 'YouGov',
      url: 'https://yougov.com/en-us/articles/48028-unacceptable-behaviors-for-people-at-the-movies-americans-have-their-say',
      detalle: 'EE. UU., 2023. 1.502 adultos. Porcentaje que consideró inaceptable cada conducta.'
    },
    respuestas: [
      ['Contestar llamadas', 87, 'hablar por teléfono', 'hablar por el móvil', 'llamadas', 'llamar', 'coger el teléfono', 'contestar el móvil', 'recibir llamadas'],
      ['Hablar', 81, 'habla', 'charlar', 'comentar', 'hablar alto', 'hablar en voz alta', 'hablar durante la película'],
      ['Pies en la butaca', 79, 'subir los pies', 'pies', 'poner los pies en el asiento', 'poner los pies en la butaca de delante', 'poner los pies en la butaca'],
      ['Llevar bebés a pelis no aptas', 78, 'llevar bebés', 'bebés', 'bebé', 'llevar un bebé', 'ir con bebés', 'llevar niños pequeños'],
      ['Usar el móvil', 66, 'móvil', 'mirar el móvil', 'teléfono', 'usar el celular', 'celular', 'whatsapp', 'mandar mensajes'],
      ['Comer o beber con ruido', 51, 'comer con ruido', 'comer haciendo ruido', 'comer ruidosamente', 'sorber', 'masticar fuerte', 'masticar con ruido', 'hacer ruido al comer']
    ]
  },
  {
    pregunta: '¿Qué verdad incómoda se atrevería la gente a soltarle a un amigo?',
    fuente: {
      entidad: 'YouGov',
      url: 'https://yougov.com/en-us/articles/17101-most-shy-away-awkward-truths',
      detalle: 'EE. UU., 2016. Selección de seis situaciones. Porcentaje que se lo diría a un amigo en cada caso.'
    },
    respuestas: [
      ['Que bebe demasiado', 66, 'alcohol', 'bebes mucho', 'bebes demasiado', 'bebe mucho', 'que bebe mucho', 'que es un borracho', 'borracho', 'alcoholismo'],
      ['Que le ponen los cuernos', 55, 'cuernos', 'infidelidad', 'su pareja le engaña', 'que le engañan', 'que su pareja le es infiel', 'te ponen los cuernos', 'le ponen los cuernos'],
      ['Que le huele el aliento', 53, 'mal aliento', 'aliento', 'halitosis', 'le huele la boca', 'que le huele la boca', 'te huele el aliento', 'te huele la boca'],
      ['Que le han cortado fatal el pelo', 44, 'corte de pelo', 'mal corte de pelo', 'pelo', 'peinado', 'mal peinado', 'que le queda mal el corte de pelo'],
      ['Que no tiene gracia', 43, 'no tienes gracia', 'no tiene gracia', 'que es aburrido', 'que no es gracioso', 'no es gracioso', 'que no hace gracia'],
      ['Que elige mal los regalos', 20, 'regalos', 'malos regalos', 'que hace malos regalos', 'que regala mal', 'que sus regalos son malos']
    ]
  },
  {
    pregunta: '¿Qué haría un cliente de restaurante con más cara que espalda?',
    fuente: {
      entidad: 'YouGov',
      url: 'https://d3nkl3psvxxpe9.cloudfront.net/documents/crosstabs_Restaurant_Etiquette.pdf',
      detalle: 'EE. UU., 2024. 1.042 adultos. Las seis conductas de clientes con mayor rechazo en la pregunta 2.'
    },
    respuestas: [
      ['Dejar a los niños a su aire', 90, 'niños', 'niños corriendo', 'dejar correr a los niños', 'no controlar a sus hijos', 'dejar a los niños sueltos', 'dejar a los niños correr'],
      ['Comérselo y negarse a pagar', 90, 'no pagar', 'irse sin pagar', 'negarse a pagar', 'hacer un simpa', 'simpa', 'no pagar la cuenta', 'no pagar el plato'],
      ['Regatear los precios', 84, 'regatear', 'precios', 'discutir los precios', 'pedir rebaja', 'pedir descuento', 'regatear el precio'],
      ['Quedarse tras el cierre', 83, 'no irse', 'quedarse hasta el cierre', 'quedarse después del cierre', 'no irse al cerrar', 'quedarse hasta tarde', 'quedarse después de cerrar'],
      ['Chasquear los dedos', 81, 'chasquidos', 'chascar los dedos', 'llamar al camarero con los dedos', 'chasquear los dedos al camarero', 'tronar los dedos'],
      ['Traer comida de fuera', 71, 'comida de fuera', 'traer bebida de fuera', 'traer su comida', 'llevar su propia comida', 'llevar comida de casa', 'llevar comida', 'traer comida']
    ]
  },
  {
    pregunta: '¿Qué tipo de pasajero de avión saca de quicio a sus compañeros de vuelo?',
    fuente: {
      entidad: 'Expedia y Northstar',
      url: 'https://www.expedia.com/stories/expedia-2013-airplane-etiquette-study/',
      detalle: 'EE. UU., 2013. 1.001 adultos que habían volado en los cinco años anteriores. Los seis tipos de pasajeros más molestos según la encuesta.'
    },
    respuestas: [
      ['Padres despistados', 41, 'padres', 'padres desatentos', 'padres que no controlan a sus hijos', 'padres que pasan de sus hijos', 'padres irresponsables'],
      ['El que patea el asiento', 38, 'patadas', 'patadas al asiento', 'patear el asiento', 'dar patadas al asiento', 'el que da patadas', 'el que da patadas al asiento'],
      ['El que huele mal', 28, 'mal olor', 'maloliente', 'el que apesta', 'olor corporal', 'el que no se ducha', 'el que huele a sudor', 'apestoso'],
      ['El borracho', 26, 'borrachos', 'ebrio', 'el que bebe', 'el que bebe demasiado', 'pasajero borracho'],
      ['El que no se calla', 23, 'hablador', 'charlatán', 'el que habla mucho', 'el que habla sin parar', 'hablar', 'pesado', 'el que no para de hablar'],
      ['El del audio a todo volumen', 19, 'música alta', 'sin auriculares', 'música', 'vídeos sin auriculares', 'el que no usa auriculares', 'el que pone música alta', 'volumen alto']
    ]
  },
  {
    pregunta: '¿Qué hace el copiloto que te saca de quicio en un viaje en coche?',
    fuente: {
      entidad: 'Expedia y GfK',
      url: 'https://www.expedia.com/stories/expedia-2015-road-rage-report-texters-enrage-fellow-drivers-most-edging-tailgaters-and-left-lane-hogs-on-list-of-most-deplorable-driver-behaviors/',
      detalle: 'EE. UU., 2015. Unas 1.065 entrevistas a adultos con carné. Conductas de los acompañantes que más molestan al volante.'
    },
    respuestas: [
      ['Decirte cómo conducir', 52, 'dar órdenes', 'criticar', 'dar instrucciones', 'decirme cómo conducir', 'corregirme', 'criticar mi conducción', 'decir cómo conducir', 'mandar'],
      ['No ayudar con la ruta', 12, 'no ayudar', 'no mirar el mapa', 'no poner el gps', 'no dar indicaciones', 'no ayudar a orientarse', 'no guiar', 'no mirar el gps'],
      ['Acaparar la radio', 10, 'radio', 'cambiar la radio', 'poner su música', 'música', 'cambiar de canción', 'controlar la música', 'tocar la radio'],
      ['Dormirse', 8, 'dormir', 'se duerme', 'quedarse dormido', 'irse a dormir', 'echarse una siesta'],
      ['Descalzarse', 7, 'quitarse los zapatos', 'quitarse las zapatillas', 'ir descalzo', 'se quita los zapatos', 'quitarse el calzado'],
      ['Picotear', 6, 'comer', 'comer en el coche', 'comer patatas', 'comer snacks', 'picar', 'comer en el auto']
    ]
  },
  {
    pregunta: '¿Qué mal hábito relacionado con dormir ha querido cambiar la gente?',
    fuente: malosHabitos,
    respuestas: [
      ['Dormir poco', 52, 'dormir menos de lo debido', 'no dormir suficiente', 'dormir pocas horas', 'no dormir', 'dormir muy poco', 'falta de sueño'],
      ['Pantallas antes de dormir', 38, 'usar el móvil', 'móvil', 'mirar el móvil', 'ver la tele', 'usar el móvil antes de dormir', 'pantallas', 'móvil en la cama'],
      ['Roncar', 32, 'ronquidos', 'roncar mucho', 'ronquido'],
      ['Dormir demasiado', 22, 'dormir mucho', 'dormir de más', 'dormir en exceso', 'dormir demasiadas horas'],
      ['Hablar en sueños', 13, 'hablar dormido', 'hablar dormida', 'hablar mientras duermes', 'hablar durmiendo', 'hablar al dormir'],
      ['Mojar la cama', 10, 'hacerse pis', 'hacerse pis en la cama', 'orinarse', 'mearse en la cama', 'mearse', 'enuresis']
    ]
  }
]

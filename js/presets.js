/* Hypothetical example structures (all names are fictional). */
(function () {
  'use strict';

  function P(name, abbr, color, seats, extra) {
    var o = { name: name, abbr: abbr, color: color, seats: seats, kind: 'party', side: 'inherit', children: [] };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  function G(name, abbr, color, kind, side, children) {
    return { name: name, abbr: abbr, color: color, seats: 0, kind: kind, side: side, children: children };
  }

  var baseSettings = {
    note: '',
    totalSeats: 0,
    headerColor: '#a2a9b1',
    boxWidth: 22,
    barWidth: 100,
    view: 'grouped',
    sort: 'order',
    label: 'name',
    showHemicycle: true,
    showHemiTotal: true,
    showBar: true,
    showMajority: true,
    showTable: true,
    colorBars: true,
    links: true,
    svgName: 'Parliament_diagram.svg',
    vacantColor: '#CCCCCC',
    sideColors: { government: '#2E7D32', opposition: '#C62828', independent: '#9E9E9E', other: '#6D4C41' }
  };

  function settings(o) {
    var s = JSON.parse(JSON.stringify(baseSettings));
    for (var k in o) s[k] = o[k];
    return s;
  }

  var PRESETS = [
    {
      id: 'nova-lusitania',
      label: 'Assembleia Nacional da República de Nova Lusitânia (400)',
      data: {
        version: 1,
        settings: settings({
          title: 'Assembleia Nacional da República de Nova Lusitânia',
          subtitle: 'XII Legislatura (2031–2035)',
          note: 'Estrutura fictícia.',
          totalSeats: 400,
          svgName: 'Nova_Lusitania_Assembly_2031.svg'
        }),
        entities: [
          G('Coalizão Progresso e Futuro', 'CPF', '#E4572E', 'coalition', 'government', [
            G('Federação Verde-Trabalhista', 'FVT', '#C0392B', 'federation', 'inherit', [
              P('Partido Trabalhista Lusitano', 'PTL', '#D7263D', 88),
              P('Partido Verde', 'PV', '#2BA84A', 22)
            ]),
            P('Partido Socialista Democrático', 'PSD', '#F46036', 43),
            P('Partido Social Liberal', 'PSL', '#F2C14E', 51)
          ]),
          G('Bloco Conservador', 'BC', '#1B4F9C', 'opp_bloc', 'opposition', [
            P('Partido da Ordem Nacional', 'PON', '#1D3557', 72),
            P('Movimento Agrário', 'MA', '#457B9D', 30)
          ]),
          P('Aliança Liberal Reformista', 'ALR', '#00A6D6', 45, { side: 'opposition' }),
          P('Frente Regionalista do Sul', 'FRS', '#7E52A0', 28, { side: 'other' }),
          P('Partido Pirata', 'PP', '#4B0082', 9, { side: 'independent' }),
          P('Independentes', 'IND', '#B0B0B0', 12, { kind: 'independent', side: 'independent' })
        ]
      }
    },
    {
      id: 'valdoria',
      label: 'Supreme Council of Valdoria (101)',
      data: {
        version: 1,
        settings: settings({
          title: 'Supreme Council of Valdoria',
          subtitle: '7th Council (2140–2145)',
          totalSeats: 101,
          view: 'parties',
          sort: 'seats',
          label: 'both',
          headerColor: '#7b2c3f',
          svgName: 'Valdoria_Supreme_Council_2140.svg'
        }),
        entities: [
          G('Crown Unity Bloc', 'CUB', '#7B2C3F', 'gov_bloc', 'government', [
            P('Royalist Union', 'RU', '#8E1B3A', 38),
            P('Valdorian Christian Democrats', 'VCD', '#E08E0B', 14)
          ]),
          G('Republican Front', 'RF', '#2D6A4F', 'opp_bloc', 'opposition', [
            P('Free Citizens Party', 'FCP', '#40916C', 21),
            P('Workers’ Commune', 'WC', '#BC0000', 12),
            P('Northern Autonomy League', 'NAL', '#3A86FF', 7)
          ]),
          P('Clergy Bench', 'CB', '#F5F5DC', 5, { kind: 'bloc', side: 'other' })
        ]
      }
    },
    {
      id: 'aurelia',
      label: 'Congreso de la Unión Aureliana (650)',
      data: {
        version: 1,
        settings: settings({
          title: 'Congreso de la Unión Aureliana',
          subtitle: 'Legislatura LXXX',
          totalSeats: 650,
          view: 'grouped',
          headerColor: '#a2a9b1',
          boxWidth: 24,
          svgName: 'Congreso_Aureliano_LXXX.svg'
        }),
        entities: [
          G('Gran Alianza Nacional', 'GAN', '#F4A300', 'coalition', 'government', [
            G('Federación del Centro', 'FC', '#FFB627', 'federation', 'inherit', [
              P('Partido Republicano Aureliano', 'PRA', '#FF9F1C', 162),
              P('Unión Cívica', 'UC', '#FFD166', 41),
              P('Partido Humanista', 'PH', '#F77F00', 18)
            ]),
            G('Federación Regionalista', 'FR', '#06D6A0', 'federation', 'inherit', [
              P('Partido de las Islas', 'PI', '#118AB2', 25),
              P('Movimiento del Altiplano', 'MDA', '#06D6A0', 22)
            ]),
            P('Partido Ecologista', 'PE', '#3BB273', 31)
          ]),
          G('Frente de Oposición Popular', 'FOP', '#9D0208', 'opp_bloc', 'opposition', [
            P('Partido Socialista Unificado', 'PSU', '#D00000', 147),
            P('Izquierda Libertaria', 'IL', '#6A040F', 39),
            P('Partido Feminista', 'PF', '#C77DFF', 17)
          ]),
          G('Bloque Soberanista', 'BS', '#283618', 'opp_bloc', 'opposition', [
            P('Patria Aureliana', 'PA', '#283618', 92),
            P('Partido Rural', 'PR', '#606C38', 24)
          ]),
          P('Independientes', 'IND', '#BDBDBD', 26, { kind: 'independent', side: 'independent' })
        ]
      }
    }
  ];

  window.WB_PRESETS = PRESETS;
  window.WB_BASE_SETTINGS = baseSettings;
})();


export const courseCategories = [
  {
    id: 'theory',
    number: '01',
    title: 'Transformer Theory',
    short: 'Understand the principles behind electrical energy transfer.',
    icon: 'activity',
    color: 'cyan',
    description: 'The fundamentals: electromagnetic induction, voltage transformation, EMF and practical operation.',
    topics: [
      {
        title: 'What is a Transformer?',
        definition: 'A transformer is a static electrical device that transfers AC electrical energy from one circuit to another through electromagnetic induction, usually changing voltage and current levels while keeping the frequency unchanged.',
        purpose: 'It allows electrical power to be transmitted and distributed at suitable voltage levels and provides electrical isolation where required.',
        construction: 'A basic transformer has a magnetic core, a primary winding and a secondary winding. The windings are electrically separate and magnetically coupled through the core.',
        working: [
          'An alternating voltage is applied to the primary winding.',
          'A magnetising current produces an alternating magnetic flux in the core.',
          'The changing flux links the secondary winding.',
          'An EMF is induced in the secondary winding according to Faraday’s law.',
          'When a load is connected, secondary current flows and power is transferred magnetically.'
        ],
        formula: 'E = 4.44 f N Φm',
        applications: [
          'Power transmission and distribution',
          'Adapters and power supplies',
          'Electrical isolation',
          'Measurement and protection systems'
        ],
        advantages: [
          'Efficient voltage conversion',
          'No moving parts in normal operation',
          'Electrical isolation can be provided'
        ],
        disadvantages: [
          'Works with changing flux, so it is intended for AC applications',
          'Has copper and core losses'
        ]
      },
      {
        title: 'Working Principle',
        definition: 'A transformer operates on the principle of mutual electromagnetic induction between two windings.',
        purpose: 'Mutual induction allows energy transfer without a direct electrical connection between the primary and secondary windings.',
        construction: 'Two windings are placed on a common magnetic core so that most of the flux produced by one winding links the other.',
        working: [
          'Alternating primary current creates changing core flux.',
          'The changing flux links both windings.',
          'An EMF is induced in each winding.',
          'The turns ratio determines the ideal voltage ratio.'
        ],
        formula: 'V₁ / V₂ ≈ N₁ / N₂',
        applications: [
          'Power transformers',
          'Distribution transformers',
          'Isolation transformers'
        ],
        advantages: [
          'Contactless energy transfer',
          'Simple and reliable operating principle'
        ],
        disadvantages: [
          'Leakage flux and losses prevent ideal behaviour'
        ]
      },
      {
        title: 'Faraday’s Law',
        definition: 'Faraday’s law states that the induced EMF in a circuit is proportional to the rate of change of magnetic flux linkage.',
        purpose: 'It explains how the changing magnetic flux produces voltage in transformer windings.',
        construction: 'A winding with N turns is linked by magnetic flux Φ. A changing flux produces an induced EMF across the winding.',
        working: [
          'Magnetic flux through the winding changes with time.',
          'Flux linkage changes.',
          'An EMF is induced whose polarity opposes the change producing it.'
        ],
        formula: 'e = −N (dΦ / dt)',
        applications: [
          'Transformers',
          'Generators',
          'Induction devices'
        ],
        advantages: [
          'Provides the fundamental explanation for induced voltage'
        ],
        disadvantages: [
          'The induced voltage depends on the rate of flux change'
        ]
      },
      {
        title: 'EMF Equation',
        definition: 'The transformer EMF equation gives the RMS induced voltage in a winding for sinusoidal core flux.',
        purpose: 'It is used to calculate primary and secondary induced voltages and turns requirements.',
        construction: 'The equation assumes sinusoidal flux and a winding of N turns linked by maximum flux Φm.',
        working: [
          'Identify frequency and maximum flux.',
          'Count the winding turns.',
          'Substitute the values into the EMF equation.'
        ],
        formula: 'E = 4.44 f N Φm',
        applications: [
          'Transformer design',
          'Turns and voltage calculations'
        ],
        advantages: [
          'Useful for quick design calculations'
        ],
        disadvantages: [
          'The constant 4.44 assumes sinusoidal flux'
        ]
      },
      {
        title: 'Applications',
        definition: 'Transformers are used wherever AC voltage levels, isolation or measurement interfaces are required.',
        purpose: 'They make generation, transmission, distribution and safe equipment operation practical.',
        construction: 'The design varies according to rating, voltage level, cooling method and application.',
        working: [
          'A suitable transformer is selected for the required voltage and power.',
          'The transformer is connected using the prescribed protection and earthing arrangements.',
          'The load receives the required voltage through electromagnetic induction.'
        ],
        formula: 'S = V I (single-phase apparent power)',
        applications: [
          'Generating stations',
          'Grid substations',
          'Industrial plants',
          'Electronic power supplies'
        ]
      }
    ]
  },

  {
    id: 'parts',
    number: '02',
    title: 'Parts & Construction',
    short: 'Explore the components inside and around a transformer.',
    icon: 'box',
    color: 'blue',
    description: 'Identify major transformer components and understand the function of each part.',
    topics: [
      {
        title: 'Magnetic Core',
        figure: {
          title: 'Figure 1: Transformer Construction',
          caption: 'Main parts and construction of a transformer.',
          src: `${import.meta.env.BASE_URL}images/transformer-construction.webp`
        },
        definition: 'The magnetic core is a laminated ferromagnetic path that carries the alternating magnetic flux.',
        purpose: 'It provides a low-reluctance path for magnetic flux and links the primary and secondary windings.',
        construction: 'It is commonly built from thin insulated sheets of electrical steel to reduce eddy-current loss.',
        working: [
          'Primary current establishes alternating flux.',
          'The core guides flux through both windings.',
          'Laminations limit circulating eddy currents.'
        ],
        formula: 'Φ = B × A',
        applications: [
          'Core-type transformers',
          'Shell-type transformers'
        ],
        advantages: [
          'Efficient magnetic coupling',
          'Reduced eddy-current loss with laminations'
        ],
        disadvantages: [
          'Core has hysteresis and eddy-current losses'
        ]
      },
      {
        title: 'Primary & Secondary Windings',
        definition: 'Windings are insulated conductors wound around the transformer core.',
        purpose: 'The primary receives electrical energy and the secondary delivers induced electrical energy to the load.',
        construction: 'Windings use copper or aluminium conductors with insulation selected for the voltage and thermal duty.',
        working: [
          'Primary current creates changing flux.',
          'The flux induces EMF in the secondary.',
          'A connected load draws secondary current.'
        ],
        formula: 'V₁ / V₂ ≈ N₁ / N₂',
        applications: ['All conventional transformers'],
        advantages: ['Reliable electromagnetic coupling'],
        disadvantages: ['Winding resistance causes copper loss']
      },
      {
        title: 'Transformer Oil',
        definition: 'Transformer oil is an insulating and cooling liquid used in many oil-immersed transformers.',
        purpose: 'It provides dielectric insulation and carries heat from active parts to cooling surfaces.',
        construction: 'Specified insulating oil fills the tank and surrounds the core and windings.',
        working: [
          'Oil contacts heated active parts.',
          'It absorbs heat.',
          'Natural or forced circulation transfers heat toward radiators or coolers.'
        ],
        formula: 'Heat transfer depends on oil flow and temperature difference.',
        applications: ['Oil-immersed distribution and power transformers'],
        advantages: ['Insulation and cooling in one medium'],
        disadvantages: ['Requires condition monitoring and safe handling']
      },
      {
        title: 'Conservator & Breather',
        definition: 'The conservator accommodates oil-volume changes; the breather helps reduce moisture entering through the air path.',
        purpose: 'Together they support oil volume management and help maintain insulating oil quality.',
        construction: 'A conservator is mounted above the main tank and connected through a pipe; a breather is fitted to the air path.',
        working: [
          'Oil expands as temperature rises and moves toward the conservator.',
          'Oil contracts as temperature falls.',
          'Air moves through the breather as the oil volume changes.'
        ],
        formula: 'Oil volume changes with temperature.',
        applications: ['Many oil-immersed transformers'],
        advantages: ['Accommodates oil expansion and contraction'],
        disadvantages: ['Requires inspection and maintenance']
      },
      {
        title: 'Buchholz Relay',
        definition: 'A Buchholz relay is a gas-actuated protective device fitted in the pipe between the main tank and conservator of suitable oil-filled transformers.',
        purpose: 'It detects certain internal faults by responding to gas accumulation or oil movement.',
        construction: 'It is installed in the connecting pipe and contains sensing elements and alarm/trip contacts.',
        working: [
          'A developing internal fault may generate gas.',
          'Gas accumulation can operate the alarm element.',
          'A severe internal fault may cause an oil surge that operates the trip element.'
        ],
        formula: 'Protection device — no general calculation formula.',
        applications: ['Suitable conservator-type oil-immersed transformers'],
        advantages: ['Provides early warning for some internal faults'],
        disadvantages: ['Not applicable to every transformer construction']
      },
      {
        title: 'Radiators & Bushings',
        definition: 'Radiators increase the cooling surface area; bushings provide insulated conductors through the grounded tank wall.',
        purpose: 'Radiators dissipate heat, while bushings maintain insulation at electrical terminals.',
        construction: 'Radiators use finned panels or tubes. Bushings use insulating materials and internal conductors.',
        working: [
          'Hot oil transfers heat to radiator surfaces.',
          'Ambient air removes heat.',
          'Bushing insulation separates the live conductor from the grounded tank.'
        ],
        formula: 'Cooling duty depends on heat transfer conditions.',
        applications: ['Power and distribution transformers'],
        advantages: ['Improves cooling and safe terminal connections'],
        disadvantages: ['Radiators require cleaning; bushings need condition monitoring']
      },
      {
        title: 'Tap Changer',
        definition: 'A tap changer changes the effective turns ratio by selecting a different winding tap.',
        purpose: 'It helps regulate the output voltage as system conditions change.',
        construction: 'Tap connections are provided on a selected winding and connected through a suitable switching arrangement.',
        working: [
          'The required tap position is selected.',
          'The effective turns ratio changes.',
          'The secondary voltage changes accordingly.'
        ],
        formula: 'V₁ / V₂ ≈ N₁ / N₂',
        applications: ['Power and distribution transformers'],
        advantages: ['Supports voltage regulation'],
        disadvantages: ['Switching equipment requires maintenance']
      }
    ]
  },

  {
    id: 'types',
    number: '03',
    title: 'Types of Transformers',
    short: 'Compare designs, phases, insulation and cooling methods.',
    icon: 'layers',
    color: 'violet',
    description: 'Learn the common classifications used in electrical engineering.',
    topics: [
      {
        title: 'Step-up Transformer',
        definition: 'A step-up transformer has a secondary voltage greater than its primary voltage.',
        purpose: 'It raises AC voltage for transmission or a specific application.',
        construction: 'In an ideal step-up transformer, the secondary has more turns than the primary.',
        working: [
          'AC is applied to the primary.',
          'Alternating flux links the windings.',
          'The larger secondary turns count induces a larger voltage.'
        ],
        formula: 'N₂ > N₁ and V₂ > V₁ (ideal)',
        applications: ['Generating station step-up systems'],
        advantages: ['Reduces current for a given transmitted power when voltage is increased'],
        disadvantages: ['Requires insulation suitable for the higher voltage']
      },
      {
        title: 'Step-down Transformer',
        definition: 'A step-down transformer has a secondary voltage lower than its primary voltage.',
        purpose: 'It reduces AC voltage to a suitable level for distribution or use.',
        construction: 'In an ideal step-down transformer, the secondary has fewer turns than the primary.',
        working: [
          'AC is applied to the primary.',
          'Changing flux links both windings.',
          'The lower secondary turns count induces a lower voltage.'
        ],
        formula: 'N₂ < N₁ and V₂ < V₁ (ideal)',
        applications: [
          'Distribution networks',
          'Power supplies'
        ],
        advantages: ['Supplies lower usable voltages'],
        disadvantages: ['Current rating and thermal design must be appropriate']
      },
      {
        title: 'Core-type & Shell-type',
        definition: 'Core-type and shell-type transformers describe the relative arrangement of core and windings.',
        purpose: 'The construction style affects magnetic path, winding arrangement and mechanical design.',
        construction: 'Core-type designs generally place windings around core limbs; shell-type designs generally surround much of the windings with the core.',
        working: [
          'Flux is established in the core.',
          'The core and windings provide magnetic coupling.',
          'The load receives induced secondary voltage.'
        ],
        formula: 'Design comparison — no single formula.',
        applications: ['Power and distribution transformers'],
        advantages: ['Each design offers different mechanical and magnetic characteristics'],
        disadvantages: ['Selection depends on rating, insulation and manufacturing constraints']
      },
      {
        title: 'Single-phase & Three-phase',
        definition: 'Transformers may be designed for single-phase or three-phase AC systems.',
        purpose: 'They match the phase arrangement of the electrical supply and load.',
        construction: 'A three-phase transformer may use a common three-limb core or a bank of single-phase units.',
        working: [
          'Each phase produces alternating flux.',
          'Windings induce the required phase voltages.',
          'The selected connection determines phase relationship.'
        ],
        formula: 'Three-phase apparent power: S = √3 V_L I_L',
        applications: [
          'Residential supplies',
          'Industrial and grid systems'
        ],
        advantages: ['Three-phase units can be compact for a given power rating'],
        disadvantages: ['Three-phase connections require correct phasing']
      }
    ]
  },

  {
    id: 'special',
    number: '04',
    title: 'Special Purpose Transformers',
    short: 'Study transformers designed for dedicated applications.',
    icon: 'sparkles',
    color: 'amber',
    description: 'Explore instrument transformers and specialist transformer designs.',
    topics: [
      {
        title: 'Autotransformer',
        figure: {
          title: 'Figure 1: Autotransformer',
          caption: 'Construction and winding arrangement of an autotransformer.',
          src: `${import.meta.env.BASE_URL}images/autotransformer.png`
        },
        definition: 'An autotransformer uses a single continuous winding with a portion common to both primary and secondary circuits.',
        purpose: 'It provides voltage adjustment with less winding material for suitable ratios.',
        construction: 'A single tapped winding is placed on a magnetic core.',
        working: [
          'Supply is applied to the winding terminals.',
          'The selected tap provides the required output voltage.',
          'Part of the winding is common to both sides.'
        ],
        formula: 'Voltage ratio follows the effective turns ratio.',
        applications: [
          'Voltage regulation',
          'Motor starting',
          'Variac-type supplies'
        ],
        advantages: ['Smaller and often more efficient for suitable ratios'],
        disadvantages: ['No galvanic isolation between input and output']
      },
      {
        title: 'Current Transformer (CT)',
        figure: {
          title: 'Figure 2: Current Transformer (CT)',
          caption: 'Current transformer construction and arrangement.',
          src: `${import.meta.env.BASE_URL}images/current-transformer.webp`
        },
        definition: 'A current transformer reproduces a reduced current proportional to the primary current for measurement and protection.',
        purpose: 'It allows instruments and protection relays to work with standard secondary current values.',
        construction: 'A primary conductor and a secondary winding are magnetically coupled through a core.',
        working: [
          'Primary line current creates core flux.',
          'A proportional current is induced in the secondary.',
          'The secondary is connected to a suitable burden and instruments.'
        ],
        formula: 'CT ratio = I₁ / I₂',
        applications: [
          'Metering',
          'Protective relays'
        ],
        advantages: ['Enables measurement of large currents'],
        disadvantages: ['A CT secondary must never be left open-circuited while primary current flows; follow approved safety procedures']
      },
      {
        title: 'Potential Transformer (PT)',
        figure: {
          title: 'Figure 3: Potential Transformer (PT)',
          caption: 'Potential transformer construction and arrangement.',
          src: `${import.meta.env.BASE_URL}images/potential-transformer.webp`
        },
        definition: 'A potential transformer reduces a high system voltage to a standard lower voltage for measurement and protection.',
        purpose: 'It provides an insulated voltage signal for meters and relays.',
        construction: 'A primary and secondary winding are placed on an insulated magnetic core.',
        working: [
          'The high voltage is applied to the primary.',
          'A proportional lower voltage is induced in the secondary.',
          'The secondary supplies measuring instruments or relays.'
        ],
        formula: 'PT ratio = V₁ / V₂',
        applications: [
          'Voltage measurement',
          'Protection systems'
        ],
        advantages: ['Allows standard-range voltage instruments to monitor power systems'],
        disadvantages: ['Accuracy and burden limits must be observed']
      },
      {
        title: 'Welding & Isolation Transformers',
        definition: 'A welding transformer supplies a suitable low-voltage, high-current output; an isolation transformer provides electrical separation between circuits.',
        purpose: 'Each is designed for a particular electrical task.',
        construction: 'The design uses winding ratios, insulation and magnetic characteristics suited to the application.',
        working: [
          'The primary receives AC input.',
          'The magnetic circuit transfers energy.',
          'The secondary produces the required output characteristics.'
        ],
        formula: 'Transformer ratio: V₁ / V₂ ≈ N₁ / N₂',
        applications: [
          'Welding equipment',
          'Electrical test benches and isolated supplies'
        ],
        advantages: ['Application-specific voltage and current characteristics'],
        disadvantages: ['Ratings and duty cycles must be respected']
      },
      {
        title: 'Pulse & Furnace Transformers',
        definition: 'Pulse and furnace transformers are specialist designs for pulse-power and industrial heating processes.',
        purpose: 'They handle waveform, current, voltage and duty requirements that differ from general-purpose transformers.',
        construction: 'Core, winding, insulation and cooling arrangements are selected for the application.',
        working: [
          'The supply waveform energises the primary.',
          'Magnetic coupling transfers energy.',
          'The secondary provides the required load supply.'
        ],
        formula: 'Use the design-specific rating and waveform equations.',
        applications: [
          'Electronics',
          'Industrial furnaces'
        ],
        advantages: ['Designed for specialised operating conditions'],
        disadvantages: ['Application-specific design and maintenance requirements']
      }
    ]
  },

  {
    id: 'connections',
    number: '05',
    title: 'Transformer Connections',
    short: 'Understand three-phase groups and special connections.',
    icon: 'workflow',
    color: 'cyan',
    description: 'Study winding connections, phase displacement and practical use cases.',
    topics: [
      {
        title: 'Star-Star (Y-Y)',
        figure: {
          title: 'Figure 1: Star–Star Connection',
          caption: 'Three-phase Star–Star transformer connection diagram.',
          src: `${import.meta.env.BASE_URL}images/star-star.png`
        },
        definition: 'A three-phase transformer connection in which both primary and secondary windings are connected in star.',
        purpose: 'It is used where star-connected voltage levels and neutral availability are required, subject to design considerations.',
        construction: 'One end of each phase winding is joined to form the star point on each side.',
        working: [
          'Each phase winding is energised from its phase voltage.',
          'The core flux induces secondary phase EMFs.',
          'The star connection provides line voltages and, when brought out, a neutral.'
        ],
        formula: 'V_L = √3 V_Ph (balanced star)',
        applications: ['Suitable high-voltage systems with appropriate design'],
        advantages: ['Neutral point can be available'],
        disadvantages: ['Unbalanced loads and third-harmonic behaviour need consideration']
      },
      {
        title: 'Delta-Delta (Δ-Δ)',
        figure: {
          title: 'Figure 2: Delta–Delta Connection',
          caption: 'Three-phase Delta–Delta transformer connection diagram.',
          src: `${import.meta.env.BASE_URL}images/delta-delta.webp`
        },
        definition: 'A three-phase transformer connection in which both primary and secondary windings form closed delta circuits.',
        purpose: 'It can supply three-phase loads without a neutral conductor.',
        construction: 'The three phase windings are connected end-to-start to form closed loops on both sides.',
        working: [
          'Each winding is connected across a line-to-line voltage.',
          'Magnetic induction produces corresponding secondary EMFs.',
          'The secondary delta supplies the three-phase load.'
        ],
        formula: 'V_L = V_Ph (delta)',
        applications: ['Industrial three-phase loads'],
        advantages: ['Can continue in open-delta at reduced capacity in certain arrangements'],
        disadvantages: ['No neutral point is available from the delta alone']
      },
      {
        title: 'Star-Delta (Y-Δ)',
        figure: {
          title: 'Figure 3: Star–Delta Connection',
          caption: 'Three-phase Star–Delta transformer connection diagram.',
          src: `${import.meta.env.BASE_URL}images/star-delta.png`
        },
        definition: 'A three-phase connection with primary windings in star and secondary windings in delta.',
        purpose: 'It is selected where the voltage ratio and phase displacement suit the system.',
        construction: 'Primary winding ends form a star point; secondary windings form a closed delta.',
        working: [
          'Primary phase voltages energise the windings.',
          'Flux induces secondary EMFs.',
          'The delta connection determines secondary line voltage and phase relation.'
        ],
        formula: 'Star: V_L = √3 V_Ph; Delta: V_L = V_Ph',
        applications: ['Selected industrial and network applications'],
        advantages: ['Can be suitable for systems where a delta secondary is desired'],
        disadvantages: ['Introduces a phase displacement that must be matched']
      },
      {
        title: 'Delta-Star (Δ-Y)',
        figure: {
          title: 'Figure 4: Delta–Star Connection',
          caption: 'Three-phase Delta–Star transformer connection diagram.',
          src: `${import.meta.env.BASE_URL}images/delta-star.png`
        },
        definition: 'A three-phase connection with primary windings in delta and secondary windings in star.',
        purpose: 'It is commonly used where a secondary neutral is required.',
        construction: 'Primary windings form a delta; one end of each secondary phase winding is joined to form a star point.',
        working: [
          'Primary delta windings receive line voltage.',
          'Flux induces secondary phase EMFs.',
          'The star secondary provides line voltage and a possible neutral.'
        ],
        formula: 'Star secondary: V_L = √3 V_Ph',
        applications: ['Distribution systems'],
        advantages: ['Neutral can be made available on the secondary'],
        disadvantages: ['The phase displacement must be considered']
      },
      {
        title: 'Scott Connection',
        figure: {
          title: 'Figure 5: Scott Connection',
          caption: 'Main and teaser transformer arrangement in a Scott connection.',
          src: `${import.meta.env.BASE_URL}images/scott-connection.webp`
        },
        definition: 'Scott connection uses two single-phase transformers, called the main and teaser transformers, to convert between three-phase and two-phase systems.',
        purpose: 'It provides a balanced phase conversion between three-phase and two-phase circuits under suitable loading.',
        construction: 'The main transformer primary is connected across two phases; the teaser primary is connected to the third phase and a centre tap, with a turns relationship of √3/2 for the teaser primary relative to the main primary.',
        working: [
          'The main primary is connected across two supply lines.',
          'Its midpoint provides the reference for the teaser connection.',
          'The teaser primary is connected from the third line to the midpoint.',
          'The secondary windings provide two output voltages displaced by 90 electrical degrees.'
        ],
        formula: 'N_teaser = (√3 / 2) N_main (for the standard Scott arrangement)',
        applications: [
          'Three-phase to two-phase conversion',
          'Special industrial loads'
        ],
        advantages: ['Can provide balanced conversion with correctly designed loads'],
        disadvantages: ['Requires correct transformer ratio and connections']
      },
      {
        title: 'Teaser Connection',
        figure: {
          title: 'Figure 6: Teaser Connection',
          caption: 'Teaser transformer arrangement used in Scott-connected phase conversion.',
          src: `${import.meta.env.BASE_URL}images/teaser-connection.png`
        },
        definition: 'The teaser transformer is the second transformer in the Scott connection.',
        purpose: 'It provides the second phase output required for two-phase conversion.',
        construction: 'Its primary is connected between the third phase and the midpoint of the main transformer primary.',
        working: [
          'The main transformer establishes the midpoint reference.',
          'The teaser primary receives the appropriate phase voltage.',
          'The teaser secondary provides the second two-phase output.'
        ],
        formula: 'Standard teaser primary turns = (√3 / 2) × main primary turns',
        applications: ['Scott-connected phase conversion'],
        advantages: ['Completes the two-phase output pair'],
        disadvantages: ['Depends on correct connection and turns ratio']
      },
      {
        title: 'Open-Delta (V-V)',
        figure: {
          title: 'Figure 7: Open Delta Connection',
          caption: 'Two-transformer open-delta three-phase arrangement.',
          src: `${import.meta.env.BASE_URL}images/open-delta.webp`
        },
        definition: 'Open-delta uses two transformers to provide three-phase transformation instead of three units in a closed delta bank.',
        purpose: 'It can maintain limited three-phase service when one transformer in a delta bank is unavailable or for smaller loads.',
        construction: 'Two transformers are connected in a V arrangement, leaving one side of the delta open.',
        working: [
          'Two transformer units provide the required line voltages.',
          'The open side completes the three-phase line arrangement through the system.',
          'The available capacity is lower than a closed-delta bank of three equal units.'
        ],
        formula: 'Capacity is approximately 57.7% of a comparable closed-delta bank using three equal units.',
        applications: ['Temporary or smaller three-phase loads'],
        advantages: ['Can provide limited service with two units'],
        disadvantages: ['Reduced capacity and less favourable regulation']
      }
    ]
  },

  {
    id: 'calculations',
    number: '06',
    title: 'Calculations',
    short: 'Solve transformer numericals with step-by-step methods.',
    icon: 'calculator',
    color: 'green',
    description: 'Build confidence with standard transformer equations and worked methods.',
    topics: [
      {
        title: 'Turns Ratio & Voltage',
        definition: 'The turns ratio relates the induced primary and secondary voltages to the number of turns.',
        purpose: 'It is used to find unknown voltage or winding turns in an ideal transformer.',
        construction: 'Use primary turns N₁, secondary turns N₂ and corresponding voltages V₁ and V₂.',
        working: [
          'Write the turns-ratio equation.',
          'Substitute the known values.',
          'Rearrange to find the unknown quantity.',
          'Check whether the transformer is step-up or step-down.'
        ],
        formula: 'V₁ / V₂ = N₁ / N₂ (ideal)',
        applications: ['Voltage and turns calculations']
      },
      {
        title: 'EMF Equation Numericals',
        definition: 'The EMF equation calculates induced RMS voltage for sinusoidal core flux.',
        purpose: 'It helps calculate induced voltage, frequency, turns or maximum flux.',
        construction: 'Use frequency f, winding turns N and maximum flux Φm.',
        working: [
          'List the known quantities with SI units.',
          'Use E = 4.44 f N Φm.',
          'Substitute carefully.',
          'Write the final value with units.'
        ],
        formula: 'E = 4.44 f N Φm',
        applications: ['Transformer design and exam numericals']
      },
      {
        title: 'Efficiency & Losses',
        definition: 'Transformer efficiency is the ratio of output power to input power.',
        purpose: 'It measures how effectively input power is converted into useful output power.',
        construction: 'The main losses are core loss and copper loss, along with smaller additional losses.',
        working: [
          'Calculate input or output power as required.',
          'Determine total losses.',
          'Apply the efficiency equation.',
          'Convert the result to percentage.'
        ],
        formula: 'η = (Output power / Input power) × 100%',
        applications: [
          'Performance assessment',
          'Transformer selection'
        ]
      },
      {
        title: 'Voltage Regulation',
        definition: 'Voltage regulation describes the change in secondary terminal voltage from no-load to load at a specified power factor.',
        purpose: 'It indicates how well the transformer maintains output voltage as load changes.',
        construction: 'It is evaluated from no-load and load secondary voltages under stated conditions.',
        working: [
          'Record no-load secondary voltage.',
          'Record full-load secondary voltage at the specified power factor.',
          'Find the voltage difference.',
          'Divide by full-load voltage and multiply by 100.'
        ],
        formula: '% Regulation = [(V_no-load − V_full-load) / V_full-load] × 100',
        applications: ['Transformer performance calculations']
      },
      {
        title: 'Open-Circuit & Short-Circuit Tests',
        definition: 'OC and SC tests are standard tests used to estimate transformer equivalent-circuit parameters and losses.',
        purpose: 'They allow performance estimation without loading the transformer to full rating.',
        construction: 'The tests use suitable voltage, current and power measuring instruments connected according to approved laboratory procedures.',
        working: [
          'OC test measurements are used mainly to estimate core-loss and shunt-branch parameters.',
          'SC test measurements are used mainly to estimate copper loss at the test current and series parameters.',
          'The measured values are then used in equivalent-circuit calculations.'
        ],
        formula: 'OC: P₀ ≈ core loss.\nSC: P_sc ≈ copper loss at test current.',
        applications: [
          'Laboratory testing',
          'Equivalent circuit and efficiency calculations'
        ]
      },
      {
        title: 'Three-phase kVA',
        definition: 'Three-phase apparent power is the product of √3, line voltage and line current for a balanced system.',
        purpose: 'It is used to determine transformer rating and load apparent power.',
        construction: 'Use line-to-line voltage and line current.',
        working: [
          'Identify line voltage and line current.',
          'Substitute in the three-phase apparent power equation.',
          'Convert VA to kVA if needed.'
        ],
        formula: 'S = √3 V_L I_L',
        applications: ['Transformer rating and load calculations']
      }
    ]
  }
];

export const starterExam = {
  id: 'fundamentals-check',
  title: 'Transformer Fundamentals — Quick Check',
  description: 'A short practice set to check your understanding. This starter quiz is not an official monthly examination.',
  questions: [
    {
      q: 'A transformer works on the principle of:',
      options: [
        'Electrolysis',
        'Mutual electromagnetic induction',
        'Chemical action',
        'Photoelectric effect'
      ],
      correct: 1,
      explanation: 'A changing magnetic flux links two windings and induces EMF by mutual induction.'
    },
    {
      q: 'Which quantity remains unchanged in an ideal transformer?',
      options: [
        'Voltage',
        'Current',
        'Frequency',
        'Power factor'
      ],
      correct: 2,
      explanation: 'A transformer changes voltage and current levels, but the supply frequency remains the same.'
    },
    {
      q: 'The unit of magnetic flux is:',
      options: [
        'Tesla',
        'Weber',
        'Henry',
        'Farad'
      ],
      correct: 1,
      explanation: 'Magnetic flux is measured in weber (Wb).'
    },
    {
      q: 'For a step-up transformer, the secondary turns are generally:',
      options: [
        'Less than primary turns',
        'Equal to primary turns',
        'Greater than primary turns',
        'Always zero'
      ],
      correct: 2,
      explanation: 'A step-up transformer has more secondary turns than primary turns.'
    },
    {
      q: 'The EMF equation for sinusoidal flux is:',
      options: [
        'E = 2.22 f N Φm',
        'E = 4.44 f N Φm',
        'E = f / N',
        'E = V I'
      ],
      correct: 1,
      explanation: 'The RMS induced EMF is E = 4.44 f N Φm for sinusoidal flux.'
    }
  ]
};

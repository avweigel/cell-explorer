// Tissue catalog. Spots are fractions of the image: x, y = center, w = view width.
export const TISSUES = [
  { key: 'liver', name: 'Liver', dataset: 'jrc_mus-liver',
    blurb: 'The body\'s chemical factory. Liver cells sit in rows next to wide blood channels, so they can take things out of the blood and put things back in.',
    spots: [
      { label: 'A blood channel (sinusoid)', x: 0.47, y: 0.60, w: 0.34, say: 'The pale, empty-looking channels carry blood past the liver cells.' },
      { label: 'A nucleus', x: 0.235, y: 0.25, w: 0.12, say: 'The large round shape holds the cell\'s DNA. Some liver cells have two.' },
      { label: 'Mitochondria up close', x: 0.36, y: 0.36, w: 0.07, say: 'The dark ovals are mitochondria. Liver cells have thousands.' },
    ] },
  { key: 'kidney', name: 'Kidney', dataset: 'jrc_mus-kidney',
    blurb: 'Filters the blood and takes back what the body needs. The tube cells that do the pumping are crammed with mitochondria.',
    spots: [
      { label: 'A tubule cut across', x: 0.60, y: 0.55, w: 0.42, say: 'A ring of cells around a central channel. Fluid flows through the middle while the cells pump salts and water back.' },
      { label: 'Mitochondria up close', x: 0.50, y: 0.50, w: 0.07, say: 'Stacks of long mitochondria. The stripes inside them are folds of membrane called cristae.' },
    ] },
  { key: 'heart', name: 'Heart', dataset: 'jrc_mus-heart-1',
    blurb: 'Muscle that never rests. Heart muscle cells are packed with contracting fibers and mitochondria, with tiny blood vessels threaded between them.',
    spots: [
      { label: 'Tiny blood vessels', x: 0.45, y: 0.45, w: 0.45, say: 'The pale gaps are capillaries. Every heart muscle cell sits close to one.' },
      { label: 'Fibers and mitochondria', x: 0.50, y: 0.50, w: 0.07, say: 'Dark mitochondria sit in rows between the fibers that contract.' },
    ] },
  { key: 'muscle', name: 'Skeletal muscle', dataset: 'jrc_mus-skel-muscle-1',
    blurb: 'The muscle that moves your skeleton. Each huge fiber is a single cell, filled almost edge to edge with contracting fibers.',
    spots: [
      { label: 'Where fibers meet', x: 0.55, y: 0.36, w: 0.30, say: 'Three or four giant muscle cells meet here, cut straight across.' },
      { label: 'Inside a fiber', x: 0.50, y: 0.50, w: 0.07, say: 'The gray tiles are bundles of contracting fibers cut end-on, with dark mitochondria squeezed between them.' },
    ] },
  { key: 'pancreas', name: 'Pancreas', dataset: 'jrc_mus-pancreas-4',
    blurb: 'Two jobs in one organ. Islet cells release hormones such as insulin into the blood. The cells around them make digestive enzymes.',
    spots: [
      { label: 'An islet', x: 0.60, y: 0.50, w: 0.60, say: 'The large pale cluster is an islet, a group of hormone-making cells.' },
      { label: 'Enzyme-making cells', x: 0.72, y: 0.07, w: 0.26, say: 'The cells full of big dark granules sit outside the islet. The granules store digestive enzymes.' },
      { label: 'Hormone granules', x: 0.50, y: 0.50, w: 0.07, say: 'Small granules with a dark core, ready to be released into the blood.' },
    ] },
  { key: 'gut', name: 'Small intestine', dataset: 'jrc_mus-duodenum-1a', em: 'fibsem-uint16',
    blurb: 'The first stretch of the small intestine. Tall cells stand side by side in a sheet and absorb nutrients from food.',
    spots: [
      { label: 'A row of cells', x: 0.50, y: 0.55, w: 0.50, say: 'Each oval nucleus belongs to one tall cell in the lining.' },
    ] },
  { key: 'lung', name: 'Lung', dataset: 'jrc_mus-lung-2a', em: 'fibsem-uint16',
    blurb: 'Mostly air. Thin walls separate the air spaces from tiny blood vessels, so oxygen only has a very short distance to cross.',
    spots: [
      { label: 'Air spaces', x: 0.55, y: 0.40, w: 0.50, say: 'The big empty areas are air sacs. The thin lines between them are the walls, and the dark blobs inside the walls are red blood cells.' },
      { label: 'A wall up close', x: 0.50, y: 0.50, w: 0.07, say: 'A thin wall between two air spaces. Tiny blood vessels run inside walls like this one.' },
    ] },
  { key: 'brain', name: 'Brain', dataset: 'jrc_mus-hippocampus-1',
    blurb: 'A piece of the hippocampus, a region important for memory. A few neuron cell bodies sit in a dense tangle of wiring from thousands of other neurons.',
    spots: [
      { label: 'A neuron cell body', x: 0.59, y: 0.30, w: 0.16, say: 'The large round cell with a pale nucleus is one neuron.' },
      { label: 'The wiring', x: 0.50, y: 0.50, w: 0.07, say: 'Every outline here is a thin branch of a neuron, cut across.' },
    ] },
  { key: 'thymus', name: 'Thymus', dataset: 'jrc_mus-thymus-1',
    blurb: 'Where T cells, a kind of white blood cell, grow up. The young T cells are packed tightly together and are almost all nucleus.',
    spots: [
      { label: 'Packed T cells', x: 0.50, y: 0.50, w: 0.07, say: 'Each cell is mostly nucleus, with only a thin rim of everything else.' },
    ] },
  { key: 'skin', name: 'Skin', dataset: 'jrc_mus-skin-1',
    blurb: 'Layers of cells, tough fibers and hair follicles.',
    spots: [
      { label: 'A hair in its follicle', x: 0.20, y: 0.62, w: 0.30, say: 'The ringed circle is a hair cut across, wrapped in the layers of its follicle.' },
      { label: 'Tough fibers', x: 0.52, y: 0.555, w: 0.05, say: 'The patches of tiny dots are bundles of collagen fibers cut end-on. They give skin its strength.' },
    ] },
];

// Familiar things for the size ruler, in micrometers.
export const SIZES = [
  { name: 'width of a human hair', um: 75 },
  { name: 'a typical animal cell', um: 20 },
  { name: 'a red blood cell', um: 7 },
  { name: 'a bacterium', um: 2 },
  { name: 'width of a mitochondrion', um: 0.5 },
  { name: 'a large virus', um: 0.1 },
  { name: 'thickness of a cell membrane', um: 0.007 },
];

export const LABEL_COLORS = { nucleus: '#5b7bd5', mito: '#e4572e', er: '#f2c14e' };
export const LABEL_NAMES = { nucleus: 'Nuclei', mito: 'Mitochondria', er: 'Endoplasmic reticulum' };

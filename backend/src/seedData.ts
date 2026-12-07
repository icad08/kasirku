import { ProductCategory } from './types';

export interface SeedProductInput {
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  image_url: string;
}

export const INITIAL_PRODUCTS: SeedProductInput[] = [
  // Kopi (5)
  {
    name: 'Kopi Susu Gula Aren',
    category: 'Kopi',
    price: 22000,
    stock: 25,
    image_url: '/images/kopi-susu-gula-aren.svg',
  },
  {
    name: 'Americano Iced',
    category: 'Kopi',
    price: 18000,
    stock: 30,
    image_url: '/images/americano-iced.svg',
  },
  {
    name: 'Caffe Latte',
    category: 'Kopi',
    price: 25000,
    stock: 20,
    image_url: '/images/caffe-latte.svg',
  },
  {
    name: 'Cappuccino',
    category: 'Kopi',
    price: 25000,
    stock: 20,
    image_url: '/images/cappuccino.svg',
  },
  {
    name: 'Caramel Macchiato',
    category: 'Kopi',
    price: 28000,
    stock: 18,
    image_url: '/images/caramel-macchiato.svg',
  },
  // Non-Kopi (3)
  {
    name: 'Matcha Latte',
    category: 'Non-Kopi',
    price: 26000,
    stock: 22,
    image_url: '/images/matcha-latte.svg',
  },
  {
    name: 'Chocolate Signature',
    category: 'Non-Kopi',
    price: 24000,
    stock: 20,
    image_url: '/images/chocolate-signature.svg',
  },
  {
    name: 'Lychee Tea',
    category: 'Non-Kopi',
    price: 18000,
    stock: 28,
    image_url: '/images/lychee-tea.svg',
  },
  // Makanan (4)
  {
    name: 'Croissant Butter',
    category: 'Makanan',
    price: 22000,
    stock: 15,
    image_url: '/images/croissant-butter.svg',
  },
  {
    name: 'Roti Bakar Cokelat Keju',
    category: 'Makanan',
    price: 20000,
    stock: 16,
    image_url: '/images/roti-bakar-cokelat-keju.svg',
  },
  {
    name: 'Pisang Goreng Crispy',
    category: 'Makanan',
    price: 18000,
    stock: 20,
    image_url: '/images/pisang-goreng-crispy.svg',
  },
  {
    name: 'Rice Bowl Chicken Teriyaki',
    category: 'Makanan',
    price: 32000,
    stock: 14,
    image_url: '/images/rice-bowl-chicken-teriyaki.svg',
  },
];

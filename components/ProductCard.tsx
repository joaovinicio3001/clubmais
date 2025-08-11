import React from 'react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  return (
    <div className="bg-dark-accent rounded-xl shadow-lg overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-primary/20 hover:shadow-2xl hover:-translate-y-1">
      <img className="w-full h-40 object-cover" src={product.imageUrl} alt={product.name} />
      <div className="p-4 flex-grow flex flex-col">
        <h4 className="text-lg font-semibold text-white">{product.name}</h4>
        <p className="text-sm text-gray-400 flex-grow">{product.category}</p>
        <p className="mt-2 text-2xl font-bold text-primary">R$ {product.price.toFixed(2)}</p>
      </div>
      <button
        onClick={() => onAddToCart(product)}
        className="w-full bg-primary text-white font-bold py-3 px-4 hover:bg-primary-hover transition-colors duration-200"
      >
        Adicionar
      </button>
    </div>
  );
};

export default ProductCard;
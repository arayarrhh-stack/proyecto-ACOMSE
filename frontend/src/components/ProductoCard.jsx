
function ProductoCard({ producto }) {
   return (
   <div className="rounded-lg shadow p-4 bg-white border border-slate-200">
      <h2 className="font-semibold text-lg">{producto.nombre}</h2>
      <p className="text-sm text-slate-500">{producto.categoria}</p>
    </div>
    );
}
export default ProductoCard;
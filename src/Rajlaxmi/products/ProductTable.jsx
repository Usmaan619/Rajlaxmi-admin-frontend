import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { getProducts, deleteProduct } from "../services/productService";

const ProductTable = () => {
  const [products, setProducts] = useState([]);
  const [deleteId, setDeleteId] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔹 GET ALL PRODUCTS
  const fetchAllProducts = async () => {
    try {
      const res = await getProducts();
      setProducts(res.data);
    } catch (error) {
      console.error("Error fetching products", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllProducts();
  }, []);

  // 🔹 DELETE PRODUCT
  const handleDelete = async () => {
    try {
      await deleteProduct(deleteId);
      setProducts((prev) =>
        prev.filter((item) => item.product_id !== deleteId)
      );
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <>
      <NavLink to="/productinfo">
        <button>Add Product</button>
      </NavLink>

      <table border="1" width="100%">
        <thead>
          <tr>
            <th>Name</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {products.map((p) => (
            <tr key={p.product_id}>
              <td>{p.product_name}</td>
              <td>₹ {p.product_price}</td>
              <td>{p.product_stock}</td>
              <td>
                <NavLink to={`/productinfo/${p.product_id}`}>Edit</NavLink>

                <button
                  onClick={() => setDeleteId(p.product_id)}
                  data-bs-toggle="modal"
                  data-bs-target="#deleteModal"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* DELETE MODAL */}
      <div className="modal fade" id="deleteModal">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-body">Are you sure you want to delete?</div>
            <div className="modal-footer">
              <button
                className="btn btn-danger"
                data-bs-dismiss="modal"
                onClick={handleDelete}
              >
                Yes Delete
              </button>
              <button className="btn btn-secondary" data-bs-dismiss="modal">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ProductTable;

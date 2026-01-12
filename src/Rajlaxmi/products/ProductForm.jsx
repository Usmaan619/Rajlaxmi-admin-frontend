import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProduct,
  getProductById,
  updateProduct,
} from "../services/productService";

const ProductForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [formData, setFormData] = useState({
    product_name: "",
    product_price: "",
    product_stock: "",
    product_category: "",
    product_description: "",
  });

  // 🔹 GET SINGLE PRODUCT (EDIT MODE)
  useEffect(() => {
    if (id) {
      getProductById(id)
        .then((res) => setFormData(res.data))
        .catch((err) => console.error(err));
    }
  }, [id]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // 🔹 CREATE / UPDATE
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (id) {
        await updateProduct(id, formData);
      } else {
        await createProduct(formData);
      }
      navigate("/");
    } catch (error) {
      console.error("Save failed", error);
    }
  };

  return (
    <div>
      <h3>{id ? "Edit Product" : "Add Product"}</h3>

      <form onSubmit={handleSubmit}>
        <input
          name="product_name"
          placeholder="Product Name"
          value={formData.product_name}
          onChange={handleChange}
          required
        />

        <input
          name="product_price"
          placeholder="Price"
          value={formData.product_price}
          onChange={handleChange}
          required
        />

        <input
          name="product_stock"
          placeholder="Stock"
          value={formData.product_stock}
          onChange={handleChange}
          required
        />

        <input
          name="product_category"
          placeholder="Category"
          value={formData.product_category}
          onChange={handleChange}
        />

        <textarea
          name="product_description"
          placeholder="Description"
          value={formData.product_description}
          onChange={handleChange}
        />

        <button type="submit">
          {id ? "Update Product" : "Create Product"}
        </button>
      </form>
    </div>
  );
};

export default ProductForm;

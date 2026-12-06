export default function CategoryHeader({ category }) {
  const heading = category.h1Heading?.trim() || category.name;
  const description =
    category.shortDescription?.trim() || category.description?.trim() || "";

  return (
    <section className="category-header">
      <div>
        <p>Home / Categories / {category.name}</p>

        <h1>{heading}</h1>

        {description ? <p>{description}</p> : null}
      </div>

      <div className="category-search">
        <input
          type="text"
          placeholder={`Search in ${category.name}`}
        />

        <button>Search</button>
      </div>
    </section>
  );
}

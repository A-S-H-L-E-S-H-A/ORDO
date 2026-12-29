type IssueDescriptionProps = {
  description?: string | null
  title?: string
}

export function IssueDescription({ description, title = 'Description' }: IssueDescriptionProps) {
  return (
    <section className="issue-description">
      <h3 className="issue-description__title">{title}</h3>
      {description && description.trim() ? (
        <p className="issue-description__content">{description}</p>
      ) : (
        <p className="issue-description__empty">No description available.</p>
      )}
    </section>
  )
}

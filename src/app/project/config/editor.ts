export const quillConfiguration: { toolbar: unknown[] } = {
  toolbar: [
    ['bold', 'italic', 'underline', 'strike'],
    ['blockquote', 'code-block'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ header: [1, 2, 3, 4, 5, 6, false] }],
    [{ color: [] as string[] }, { background: [] as string[] }],
    ['link'],
    ['clean']
  ]
};

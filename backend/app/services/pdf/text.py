from xml.sax.saxutils import escape


def esc(value) -> str:
    """Escapa texto do usuário antes de entrar na marcação de um Paragraph do ReportLab.

    Sem isso, um nome como <img src='/etc/passwd'/> faz o ReportLab abrir arquivos do
    servidor, e uma tag malformada derruba a geração do relatório.
    """
    if value is None:
        return ""
    return escape(str(value))

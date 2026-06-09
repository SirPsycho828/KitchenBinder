interface PageIntroProps {
  children: React.ReactNode
}

export function PageIntro({ children }: PageIntroProps) {
  return (
    <p className="text-sm text-muted-foreground leading-relaxed -mt-1">
      {children}
    </p>
  )
}

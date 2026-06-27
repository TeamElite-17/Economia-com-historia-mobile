const fs = require('fs');
const path = require('path');

const file = 'src/mobile/education-app.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Replace the COLORS and TYPE_BADGE_STYLES definition
const themesBlock = `const THEMES = {
  dark: {
    background: '#0D0809',
    surface: '#1A1114',
    surfaceAlt: '#251A1E',
    surfaceStrong: '#301F25',
    card: '#1E1318',
    text: '#F2EBE5',
    textSoft: '#C8BDB8',
    muted: '#8A7E7A',
    primary: '#9B2335',
    primaryLight: '#C0394A',
    primaryDark: '#6B0F1A',
    gold: '#E8B84B',
    goldLight: '#F0CA72',
    green: '#3AAF72',
    greenLight: '#52C98A',
    orange: '#E8652A',
    orangeLight: '#F07A45',
    border: '#2A1E22',
    borderLight: '#362830',
    overlay: 'rgba(9,4,6,0.75)',
  },
  light: {
    background: '#FAF8F8',
    surface: '#FFFFFF',
    surfaceAlt: '#F3EFEF',
    surfaceStrong: '#EBE5E6',
    card: '#FFFFFF',
    text: '#1A1113',
    textSoft: '#5C4E52',
    muted: '#96888C',
    primary: '#B82337',
    primaryLight: '#D93A4F',
    primaryDark: '#7E1A29',
    gold: '#D49A1C',
    goldLight: '#EBC164',
    green: '#2D965E',
    greenLight: '#45C282',
    orange: '#D95318',
    orangeLight: '#ED7D48',
    border: '#E8E2E3',
    borderLight: '#DDD5D6',
    overlay: 'rgba(250,248,248,0.75)',
  }
};

let activeTheme: 'light' | 'dark' = 'dark';

const COLORS = {
  get background() { return THEMES[activeTheme].background; },
  get surface() { return THEMES[activeTheme].surface; },
  get surfaceAlt() { return THEMES[activeTheme].surfaceAlt; },
  get surfaceStrong() { return THEMES[activeTheme].surfaceStrong; },
  get card() { return THEMES[activeTheme].card; },
  get text() { return THEMES[activeTheme].text; },
  get textSoft() { return THEMES[activeTheme].textSoft; },
  get muted() { return THEMES[activeTheme].muted; },
  get primary() { return THEMES[activeTheme].primary; },
  get primaryLight() { return THEMES[activeTheme].primaryLight; },
  get primaryDark() { return THEMES[activeTheme].primaryDark; },
  get gold() { return THEMES[activeTheme].gold; },
  get goldLight() { return THEMES[activeTheme].goldLight; },
  get green() { return THEMES[activeTheme].green; },
  get greenLight() { return THEMES[activeTheme].greenLight; },
  get orange() { return THEMES[activeTheme].orange; },
  get orangeLight() { return THEMES[activeTheme].orangeLight; },
  get border() { return THEMES[activeTheme].border; },
  get borderLight() { return THEMES[activeTheme].borderLight; },
  get overlay() { return THEMES[activeTheme].overlay; },
};

const TYPE_BADGE_STYLES = {
  get video() { return { label: 'Vídeo', backgroundColor: COLORS.primary, textColor: '#FFFFFF' }; },
  get article() { return { label: 'Artigo', backgroundColor: '#1E4FA5', textColor: '#FFFFFF' }; },
  get podcast() { return { label: 'Podcast', backgroundColor: '#1B6B42', textColor: '#FFFFFF' }; },
};`;

const targetColorsIndexStart = content.indexOf('const COLORS = {');
const targetColorsIndexEnd = content.indexOf('} as const;', targetColorsIndexStart);
if (targetColorsIndexStart !== -1 && targetColorsIndexEnd !== -1) {
  const badgeStylesEnd = targetColorsIndexEnd + 10;
  const before = content.substring(0, targetColorsIndexStart);
  const after = content.substring(badgeStylesEnd);
  content = before + themesBlock + after;
  console.log('Successfully replaced COLORS and TYPE_BADGE_STYLES');
} else {
  console.error('Could not find COLORS block');
}

// 2. Modify AppContextValue
const targetContextType = `  theme: 'light' | 'dark';
  toggleTheme: () => void;
};`;
const contextTypeIndex = content.indexOf('  logout: () => void;\n};');
if (contextTypeIndex !== -1) {
  content = content.replace('  logout: () => void;\n};', '  logout: () => void;\n' + targetContextType);
  console.log('Successfully modified AppContextValue');
} else {
  console.error('Could not find logout: () => void; in AppContextValue');
}

// 3. Modify MobileAppProvider to load scheme and toggleTheme
const providerStartTarget = 'export function MobileAppProvider({ children }: { children: ReactNode }) {';
const providerStartIndex = content.indexOf(providerStartTarget);
if (providerStartIndex !== -1) {
  const providerSetup = `export function MobileAppProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<'light' | 'dark'>(systemScheme === 'light' ? 'light' : 'dark');

  useEffect(() => {
    activeTheme = theme;
  }, [theme]);

  const toggleTheme = () => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  };`;
  content = content.replace(providerStartTarget, providerSetup);
  console.log('Successfully added theme hook to MobileAppProvider');
} else {
  console.error('Could not find MobileAppProvider start');
}

// 4. Update the return value in MobileAppProvider context value
const returnContextValueTarget = `      login,
      register,
      logout,
    };`;
const returnContextValueReplacement = `      login,
      register,
      logout,
      theme,
      toggleTheme,
    };`;
const returnContextIndex = content.indexOf(returnContextValueTarget);
if (returnContextIndex !== -1) {
  content = content.replace(returnContextValueTarget, returnContextValueReplacement);
  console.log('Successfully returned theme and toggleTheme in context value');
} else {
  console.error('Could not find return context value block');
}

// 5. Update context value dependencies array
const dependencyTarget = `  }, [user, forumPosts, contentLikes, forumPostLikes, replyLikes, isAuthenticated, dataVersion, profileId]);`;
const dependencyReplacement = `  }, [user, forumPosts, contentLikes, forumPostLikes, replyLikes, isAuthenticated, dataVersion, profileId, theme]);`;
if (content.includes(dependencyTarget)) {
  content = content.replace(dependencyTarget, dependencyReplacement);
  console.log('Successfully updated AppContextValue dependencies');
} else {
  console.error('Could not find dependency array in MobileAppProvider');
}

// 6. Update PageShell to include dynamic toggleTheme button
const brandBarTarget = `<View style={styles.brandBar}>
        <View style={styles.brandLogoWrap}>
          <AppIcon color={COLORS.gold} />
        </View>
        <View style={styles.brandCopy}>
          <Text style={styles.brandTitle}>Economia com História</Text>
          <Text style={styles.brandSubtitle}>Economia · História · Angola</Text>
        </View>
        <View style={styles.brandBadge}>
          <Ionicons name="notifications-outline" size={18} color={COLORS.muted} />
        </View>
      </View>`;

const brandBarReplacement = `const { theme, toggleTheme } = useMobileApp();
  return (
    <SafeAreaView style={styles.shell} edges={['top']}>
      <View style={styles.brandBar}>
        <View style={styles.brandLogoWrap}>
          <AppIcon color={COLORS.gold} />
        </View>
        <View style={styles.brandCopy}>
          <Text style={styles.brandTitle}>Economia com História</Text>
          <Text style={styles.brandSubtitle}>Economia · História · Angola</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable style={styles.brandBadge} onPress={toggleTheme}>
            <Ionicons name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'} size={18} color={COLORS.text} />
          </Pressable>
          <View style={styles.brandBadge}>
            <Ionicons name="notifications-outline" size={18} color={COLORS.muted} />
          </View>
        </View>
      </View>`;

const pageShellStartTarget = `function PageShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideNav =
    pathname.startsWith('/conteudo/') || pathname.startsWith('/quiz/') || pathname.startsWith('/forum/');

  return (
    <SafeAreaView style={styles.shell} edges={['top']}>
      <View style={styles.brandBar}>`;

const pageShellStartReplacement = `function PageShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideNav =
    pathname.startsWith('/conteudo/') || pathname.startsWith('/quiz/') || pathname.startsWith('/forum/');
  const { theme, toggleTheme } = useMobileApp();

  return (
    <SafeAreaView style={styles.shell} edges={['top']}>
      <View style={styles.brandBar}>`;

if (content.includes(brandBarTarget)) {
  content = content.replace(brandBarTarget, `<View style={styles.brandBar}>
        <View style={styles.brandLogoWrap}>
          <AppIcon color={COLORS.gold} />
        </View>
        <View style={styles.brandCopy}>
          <Text style={styles.brandTitle}>Economia com História</Text>
          <Text style={styles.brandSubtitle}>Economia · História · Angola</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable style={styles.brandBadge} onPress={toggleTheme}>
            <Ionicons name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'} size={18} color={COLORS.text} />
          </Pressable>
          <View style={styles.brandBadge}>
            <Ionicons name="notifications-outline" size={18} color={COLORS.muted} />
          </View>
        </View>
      </View>`);
  
  // also replace pageShell signature to load hook
  content = content.replace(pageShellStartTarget, pageShellStartReplacement);
  console.log('Successfully added theme switcher in PageShell BrandBar');
} else {
  console.error('Could not find BrandBar target in PageShell');
}

// 7. Redesign ContentDetailScreen comment section
const contentCommentsTarget = `      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Comentários</Text>
        <TextInput style={[styles.input, styles.inputMultiline]} value={comment} onChangeText={setComment} placeholder="Adicionar um comentário" placeholderTextColor="#8B8680" multiline />
        <Pressable style={[styles.primaryButton, { marginTop: 10, alignSelf: 'flex-end' }]} onPress={submitComment}>
          <Text style={styles.primaryButtonText}>Comentar</Text>
        </Pressable>
        {comments.map((item) => (
          <View key={item.id} style={styles.commentRow}>
            <View style={styles.commentAvatar}><Text style={styles.commentAvatarText}>{item.user.slice(0, 1)}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.commentName}>{item.user}</Text>
              <Text style={styles.commentText}>{item.text}</Text>
              <Text style={styles.metaText}>{formatDate(item.date)}</Text>
            </View>
          </View>
        ))}
      </View>`;

const contentCommentsReplacement = `      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Comentários</Text>
        
        {/* Compositor de Comentários */}
        <View style={styles.composerCard}>
          <Avatar uri={user.avatar} size={36} />
          <View style={styles.composerInputWrap}>
            <TextInput
              style={styles.composerInput}
              value={comment}
              onChangeText={setComment}
              placeholder={isAuthenticated ? "Adicionar um comentário..." : "Entra para comentar"}
              placeholderTextColor={COLORS.muted}
              editable={isAuthenticated}
              multiline
            />
            <Pressable 
              style={[styles.composerSendBtn, !comment.trim() && { opacity: 0.5 }]} 
              onPress={submitComment}
              disabled={!comment.trim()}
            >
              <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Lista de Comentários */}
        <View style={{ gap: 12, marginTop: 16 }}>
          {comments.map((item) => (
            <View key={item.id} style={styles.commentCard}>
              <View style={styles.commentHeader}>
                <View style={styles.commentAvatar}>
                  <Text style={styles.commentAvatarText}>{item.user.slice(0, 1).toUpperCase()}</Text>
                </View>
                <View style={styles.commentMeta}>
                  <Text style={styles.commentName}>{item.user}</Text>
                  <Text style={styles.commentDate}>{formatDate(item.date)}</Text>
                </View>
              </View>
              <Text style={styles.commentBody}>{item.text}</Text>
            </View>
          ))}
        </View>
      </View>`;

if (content.includes(contentCommentsTarget)) {
  content = content.replace(contentCommentsTarget, contentCommentsReplacement);
  console.log('Successfully updated comments design in ContentDetailScreen');
} else {
  console.error('Could not find ContentDetailScreen comments target block');
}

// 8. Redesign ForumThreadScreen comment section
const forumCommentsTarget = `      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Respostas</Text>
        {replies.length > 0 ? replies.map((reply) => {
          const replyAuthor = getUserById(reply.authorId);
          const replyLiked = isReplyLiked(reply.id);
          const replyLikeCount = getReplyLikeCount(reply.id);
          return (
            <View key={reply.id} style={styles.commentRow}>
              <Avatar uri={replyAuthor?.avatar ?? ''} size={36} />
              <View style={{ flex: 1 }}>
                <Text style={styles.commentName}>{replyAuthor?.name}</Text>
                <Text style={styles.commentText}>{reply.content}</Text>
        <View style={styles.replyMetaRow}>
          <Text style={styles.metaText}>{formatDate(reply.publishedAt)}</Text>
          <Ionicons name="heart-outline" size={12} color={COLORS.muted} />
          <Text style={styles.metaText}>{replyLikeCount}</Text>
          <Pressable style={styles.replyLikeButton} onPress={() => toggleReplyLike(reply.id)}>
            <Ionicons name={replyLiked ? 'heart' : 'heart-outline'} size={14} color={replyLiked ? COLORS.primary : COLORS.muted} />
          </Pressable>
        </View>
              </View>
            </View>
          );
        }) : <Text style={styles.emptyText}>Ainda não há respostas.</Text>}
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Adicionar resposta</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          value={comment}
          onChangeText={setComment}
          placeholder={isAuthenticated ? 'Escreve a tua resposta' : 'Entra para responder'}
          placeholderTextColor="#8B8680"
          editable={isAuthenticated}
          multiline
        />
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <Pressable
          style={[styles.primaryButton, { marginTop: 10, opacity: sending ? 0.6 : 1 }]}
          onPress={() => {
            if (!isAuthenticated) router.push('/perfil');
            else void submitReply();
          }}
          disabled={sending}
        >
          <Text style={styles.primaryButtonText}>{sending ? 'A enviar...' : isAuthenticated ? 'Responder' : 'Entrar para responder'}</Text>
        </Pressable>
      </View>`;

const forumCommentsReplacement = `      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Respostas</Text>
        <View style={{ gap: 12, marginTop: 8 }}>
          {replies.length > 0 ? replies.map((reply) => {
            const replyAuthor = getUserById(reply.authorId);
            const replyLiked = isReplyLiked(reply.id);
            const replyLikeCount = getReplyLikeCount(reply.id);
            return (
              <View key={reply.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <Avatar uri={replyAuthor?.avatar ?? ''} size={36} />
                  <View style={styles.commentMeta}>
                    <Text style={styles.commentName}>{replyAuthor?.name}</Text>
                    <Text style={styles.commentDate}>{formatDate(reply.publishedAt)}</Text>
                  </View>
                  <Pressable 
                    style={[styles.commentLikeBtn, replyLiked && { borderColor: COLORS.primary }]} 
                    onPress={() => toggleReplyLike(reply.id)}
                  >
                    <Ionicons 
                      name={replyLiked ? 'heart' : 'heart-outline'} 
                      size={13} 
                      color={replyLiked ? COLORS.primary : COLORS.muted} 
                    />
                    <Text style={[styles.commentLikeCount, replyLiked && { color: COLORS.primary }]}>
                      {replyLikeCount}
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.commentBody}>{reply.content}</Text>
              </View>
            );
          }) : <Text style={styles.emptyText}>Ainda não há respostas.</Text>}
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Adicionar resposta</Text>
        <View style={styles.composerCard}>
          <Avatar uri={user?.avatar ?? ''} size={36} />
          <View style={styles.composerInputWrap}>
            <TextInput
              style={styles.composerInput}
              value={comment}
              onChangeText={setComment}
              placeholder={isAuthenticated ? 'Escreve a tua resposta...' : 'Entra para responder'}
              placeholderTextColor={COLORS.muted}
              editable={isAuthenticated}
              multiline
            />
            <Pressable
              style={[styles.composerSendBtn, (!comment.trim() || sending) && { opacity: 0.5 }]}
              onPress={() => {
                if (!isAuthenticated) router.push('/perfil');
                else void submitReply();
              }}
              disabled={!comment.trim() || sending}
            >
              <Ionicons name="arrow-up" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
        {error ? <Text style={[styles.errorText, { marginTop: 8 }]}>{error}</Text> : null}
      </View>`;

if (content.includes(forumCommentsTarget)) {
  content = content.replace(forumCommentsTarget, forumCommentsReplacement);
  console.log('Successfully updated replies/comments design in ForumThreadScreen');
} else {
  // Let's try matching with normalized carriage returns
  const normalizedContent = content.replace(/\r\n/g, '\n');
  const normalizedTarget = forumCommentsTarget.replace(/\r\n/g, '\n');
  if (normalizedContent.includes(normalizedTarget)) {
    content = normalizedContent.replace(normalizedTarget, forumCommentsReplacement);
    console.log('Successfully updated replies/comments design in ForumThreadScreen (after normalisation)');
  } else {
    console.error('Could not find ForumThreadScreen comments target block');
  }
}

// 9. Wrap StyleSheet with getStyles and setup styles Proxy
const stylesheetStartStr = 'const styles = StyleSheet.create({';
const stylesheetStartIndex = content.indexOf(stylesheetStartStr);

if (stylesheetStartIndex !== -1) {
  let stylesheetBody = content.substring(stylesheetStartIndex + stylesheetStartStr.length);
  // Remove the trailing }); at the end of the file
  stylesheetBody = stylesheetBody.replace(/\}\);\s*$/, '');

  // Replace COLORS. with c. inside the stylesheet
  stylesheetBody = stylesheetBody.replace(/\bCOLORS\b/g, 'c');

  // Insert new modern elements styles inside the stylesheet body
  const customStyles = `
  /* ── Modern Comments & Composers ─────────────────────────── */
  composerCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: c.border,
    marginTop: 8,
  },
  composerInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surfaceAlt,
    borderRadius: 24,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
    minHeight: 44,
    borderWidth: 1,
    borderColor: c.border,
  },
  composerInput: {
    flex: 1,
    color: c.text,
    fontSize: 14,
    maxHeight: 120,
    paddingVertical: 8,
    paddingRight: 8,
  },
  composerSendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentCard: {
    backgroundColor: c.surface,
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: c.border,
  },
  commentHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  commentMeta: {
    flex: 1,
  },
  commentName: {
    fontSize: 13,
    fontWeight: '800',
    color: c.text,
  },
  commentDate: {
    fontSize: 11,
    color: c.muted,
    marginTop: 1,
  },
  commentBody: {
    fontSize: 13,
    lineHeight: 19,
    color: c.textSoft,
    paddingLeft: 48,
  },
  commentLikeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: c.surfaceAlt,
    borderWidth: 1,
    borderColor: c.border,
  },
  commentLikeCount: {
    fontSize: 11,
    fontWeight: '800',
    color: c.muted,
  },
`;

  // We add this style chunk at the start of the stylesheet body
  stylesheetBody = customStyles + stylesheetBody;

  // Let's construct the complete dynamic stylesheet setup
  const dynamicStylesheetSetup = `const stylesCache: any = { light: null, dark: null };
function getStyles(theme: 'light' | 'dark') {
  if (!stylesCache[theme]) {
    const c = THEMES[theme];
    stylesCache[theme] = StyleSheet.create({
${stylesheetBody}
    });
  }
  return stylesCache[theme];
}

const styles = new Proxy({}, {
  get(target, prop) {
    return getStyles(activeTheme)[prop];
  }
}) as any;
`;

  const beforeStyle = content.substring(0, stylesheetStartIndex);
  content = beforeStyle + dynamicStylesheetSetup;
  console.log('Successfully wrapped stylesheet with getStyles and activeTheme Proxy');
} else {
  console.error('Could not find stylesheet start block');
}

fs.writeFileSync(file, content, 'utf8');
console.log('Successfully wrote changes back to education-app.tsx');

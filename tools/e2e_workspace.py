#!/usr/bin/env python3
"""Generate a separate CDP-pipe E2E workspace. Preserve upstream source and tests."""
import hashlib,sys
from pathlib import Path
src=Path(__file__).resolve().parents[1]
if len(sys.argv)!=2: sys.exit('Pass one new output directory')
dst=Path(sys.argv[1]).resolve()
if dst.exists() or src in dst.parents:sys.exit('Choose a new path outside this checkout')
# The cut points below are specific to this source revision. Fail closed on drift.
expected={
 'agent.blood': '334d5859b5a07087a069e32095d9771d5dfa0a2fb6540cf3ce5cd29675d4197e',
 'agent_edit.blood': '0e864e8afc35cb9b767e2bf6dc1cddd0d952967bea346a4fdb8790bdccfac215',
 'agent_focus.blood': '8a40e9ce72272102891dbf9acb3c67c9c862e51598cb2507c5b4085738bdfe19',
 'agent_guard.blood': '1cf18a0037b66098d2acb25cedc929a97052e753a5a75d1c35ffbc484474e331',
 'agent_http.blood': 'd81c81f2600a3ce8981991aa12ff4e221ae032443f68a4c61d5f6eb48cba4602',
 'agent_memory.blood': '54c29ab3f0b96da1a4746988f06dfbaa777c80772ee63f2fcbd6d2f164c35af4',
 'agent_model.blood': '582135041cc2d0b49b2a579e0ad27adf1f704db4c6303142d697b7b7399dd84b',
 'agent_parse.blood': '64564fd108ffbbbd8b64b42844ca1f3dd1514bc719764997b17d1520755225a5',
 'agent_prompt.blood': '70aa29b18b60a8047cc07ead0d1ad729e850adf711d91e9b2ad0378143508e9a',
 'agent_provider.blood': '1c13c4ee077c964c3589e95026b4dfce9728f3a679c40169e20d01a279063103',
 'agent_session.blood': '06c0fbef6c6ceaba1eef456a6e42d1ffedf0dbc9aa09a06ab9ec101c0af62608',
 'agent_wire.blood': '5cf33d77e48ac86e6509778666296eb0990c9db8ec0f5177ad93affbdb0dcfee',
 'api.blood': '1e80dc371b12538942fd0372f9483dd3dd9004a21ee6c127a3571cf6b6154b91',
 'api_png.blood': 'da72534a19830a34576501ff78a5bd5e72eb98dbc5561bec9c998794167600a1',
 'bidi.blood': '13c313f4f43c1c2aac3cc5c32092aad08f833eedd0dc1f7c1f3367dd6ade69d5',
 'bidi_bluetooth.blood': '1131e8746c558c6d97c43016287e1194071a04b8e8702421a4180966ec25fe47',
 'bidi_browser.blood': '7f0b5dd104c0c5f0288f61abe92873dda6ee6b9fea8413608775961d0a3ca627',
 'bidi_channel.blood': '5e2646ca007a984474159876b5abbe54a8294f024cef9625b6cd73cf49427b5d',
 'bidi_emulation.blood': '0bc62768d24d1f06e75e8868ea2b947a38131861b16b097eaf52f69e89963431',
 'bidi_events.blood': '8243ffc96cbe75a35b5de36d2b877f80dea5e95c4da513119a4c413cdd23d188',
 'bidi_frames.blood': '0db952eb6185e216e0049685d503b3ae4441398c116ab0f0c17b44f5c8856213',
 'bidi_hints.blood': '8d1f3da2ea88e7f18c7d2c8df796784ae38219c892bdb350ac96e8d2eb6d46c7',
 'bidi_network.blood': 'd6d20d4e467976843c52221fcdcb537305087d1a38b32bb8ee1958ac6081ebd9',
 'bidi_nodes.blood': '7cf449f69bd797fe94ca03e26fda74111529f6243bf47d851058c0a7f345aa4b',
 'bidi_page.blood': '67c8a2c0e06ca5eb9b8388f1c2ac05ed1c9563c19504f20a2ee398dda39b3a34',
 'bidi_pattern.blood': '8ff4082c60a2061aae3f891a12d69b29f444347579e8a3d5a6ba7c5a8fff085e',
 'bidi_preload.blood': '9f122a4b5d7ec60f225693f8b3f4bc262e209301a5a792faf6451e0cb5e85d0e',
 'bidi_request.blood': 'e4242268f17efb8b4b9faad1c9c8e591d3773b994df220c304f5703b0251b372',
 'bidi_shared.blood': '8510f351207b2b04e8bbb8d25d7adf35a4fb8693b41dccb3ca358c484949aebe',
 'bidi_users.blood': '59c046a165612b4e58f921cf9b12f83a9ede1c8a135bac6dde4fb239858955b0',
 'bidi_validate.blood': '540f94e52c26000083163f4692f440c9a424c030f57ce4bd997f2133de9d6197',
 'bidi_values.blood': '4e1834231b12d044a0855d63e256d590850b251b20d7bf5c172383549d1f1039',
 'cdp_a11y.blood': '39becfd7962139390c6d6b04700b3a203c868ca3bc58162ffe19b55c4e51f8ee',
 'cdp_axname.blood': '7cc5eb12c9f36a0d089377da4960d8ce4cb573f08efbe9482db030fb70f641de',
 'cdp_axtree.blood': '794257fb703d6d4fa72f60796c0fce92264056f781e632f465c87e82601dfec5',
 'cdp_capture.blood': 'd43f16d61050fcab9b95d04043a39bf7478b5302223954141a2ef4c38fb4014d',
 'cdp_checkpoint.blood': 'bd83ccbce673835d8c90ed321bb4b01fab3db9567f5baa8b18410bb89c8d16f2',
 'cdp_cli.blood': 'daa09dbe84393460bec01c6c6a98376ccf178e334c02123bdc790bb23b239f9f',
 'cdp_commands.blood': '6d341cff1464b74517400ca510f8474781a29c65372e3faf9f240e424e260517',
 'cdp_console.blood': '14652757885f1a3a460a4e5c55af7721fe5740c6d08aca9d83369eb96850e01b',
 'cdp_cookies.blood': '1c6d00b6ee2a38b4aa8a53e1d40638a4e45266960a14abcc07ddcc429e0b8721',
 'cdp_coverage.blood': '89f36665874867424f41ce183a51af4e7fa4d0db996e59afa8da04d4e1b16b0d',
 'cdp_cycle.blood': '4f1300295756e92e1374a39759b82a9b4cc0632c0d1face99892830e35b3e7d6',
 'cdp_deep.blood': '6e115ee96b6abce7c168fd3e9059146b5453b58b672ceadf14db78f230d851f6',
 'cdp_dom.blood': 'b0a1e4deb87dba07fffc7f5c46a180922ec9c3b7c4b7192d96fae61db7bd6fa9',
 'cdp_download.blood': 'ebc0975c976e47e65bde9aae975165c89154dded08bef068867d4bf6cc481a6c',
 'cdp_emulation.blood': '8db73b731f2da5b16991c484bf89bf944dba1918e85d7b3b5df297ae193cce5b',
 'cdp_fetch.blood': 'f2e59d656c4f4e1dc93208e89f6a7638e18a7022cbcd7e3cbb1ce04da8c6db68',
 'cdp_frames.blood': '0a6390c1b6c4790a32dbcb4799da6ba5123f6cdf23b74c3cd330b218ac242b17',
 'cdp_front.blood': '8bbe2e7607a5eb85f17d9af458f3698e84daee622d179cfd31da4e66d81ae765',
 'cdp_heap.blood': '8c2a48b94edc7dab3e3a4a6408903b739b9bb1c26b1a6d24453bc1ed6bd30871',
 'cdp_input.blood': '241088b3dc468331e5f5eea943a32064f3aa93bc896ed03649c717c37b41fa66',
 'cdp_json.blood': '8b2d83eff48ed7aa7d2b045f4fd0548d5f5c0b6d7d0aee1e6fcd2ac5277e2775',
 'cdp_launcher.blood': 'f42f220767042cd5ff3f2ec654b08512089de770df40137d199ed1105f58f6b0',
 'cdp_nav.blood': 'adaaac697b108f5c0cc43a19fe7818217f9a3ab454d2a51a87e67f85a1b8ef09',
 'cdp_net.blood': '3825fc6323e92e95e18ce81426ae9fc22a9d898076301acf834e926627b145f8',
 'cdp_objects.blood': '079aea04dc30dcc7bd73aa7cf61140b4d5525c2768e51925854519bcc5d3609e',
 'cdp_observation.blood': '02835c01e59246d41eaf9a325b5769a1583df27ddedd1385244bed610296393b',
 'cdp_page.blood': '9e94588dd791ee0af39bc66c2337516958b0aebc1d24fa02e88722bfbb76a76b',
 'cdp_permissions.blood': 'd78328b6744667f463bdd7a29a179cb759d3aeb8822daf45be842ff5f615e2f7',
 'cdp_pool.blood': 'b5ded8c05330e46617cd04e12e91e5cff9d400600fa0165bc40fab114d522c5e',
 'cdp_runtime.blood': '29ca800e51ce2ddbe9c80facb6571c52b6347d2cf07edd0b0b77ba37379b2772',
 'cdp_screencast.blood': 'e9a563a35d42d482cb90465f30f9ca6a8065208f147b7390bb3ba28d1a3553cb',
 'cdp_session.blood': 'a3f58172ff6813f26a893b68d08a47fcd08bf95bff44f665675f39a085b65b75',
 'cdp_storage.blood': '87dd11cfe94e98106da0291411c509f9b0e16d6f7b44c0a0226855d6ca609d46',
 'cdp_target.blood': 'e7fa453c89195a0458887e994c6077d18760ce3bc6a300a797b5e8f17a9bb9b1',
 'cdp_tracing.blood': 'a651da7ea6a9440c7f931a1256b2f54313c38c43fce16cafc5756274938af8f6',
 'cdp_upload.blood': '82b2b91e2c7e1ec9fbe69719e31a8b2b6e1de250ccc0b71c8a3082b652d57a55',
 'cdp_ws.blood': '55d2e3735ea5e15ce56cc2a46fa54b926b1b61cc21ad0eb4cd677df28a4d9745',
 'cli.blood': 'dc8ac6129a48e7d27e126581ad92d327e25fdb303b4ad536ded739b31248af19',
 'cli_files.blood': 'a20863a14c82711916d96d242df15b263056cebc80a1a064b915ae36fc1262f7',
 'cli_many.blood': 'dafa913356e13b77b64d69827cdbccc315c6ad4ff75c78b2fcc8fe79e26d7ddf',
 'control.blood': '1b27d46cf69e72cb130211a38be824c472b89680b97b7b5ccfef6e3fa925fa63',
 'control_actions.blood': 'f78c7b990ca8aa80e4726001c2335b87fa1834bc7a05662520f20eb4d5d83eb3',
 'control_autofill.blood': '0177c3b5c5bf21309addacdc9473bbfc469bb5ee5fc5551e36c5382e2ba1be86',
 'control_capture.blood': 'cc38e3a6ddd561a533046275c4998a03dde7920e3af34778d7538d08c86542bc',
 'control_downloads.blood': 'df7f4c985b144465c95aebcf9068dad6f396d7a308fb1fa8598d85d628e212ff',
 'control_elements.blood': 'dcbcac83febf2bef3f4e593f508e3a4a9d8cdd6c863cd837904a7fd45cda4f1a',
 'control_extensions.blood': '24bd109cffe4d39804d45fcdbdd044f804fca3f8b69872f3c978816ad3f03be1',
 'control_input.blood': '3b3d669286a998e67d055af0c4f78bfd583f654011fe237742695453ec810372',
 'control_inspector.blood': '66b4231c1ecab74fa2ed9e4cb545bfc7e16c43990131f6c06c99a5f03a5a3d08',
 'control_model.blood': 'b5acf5478f63f4c85f5b580dccfe81e6a8909e78cbaf5923a835b4e30b15e12a',
 'control_network.blood': '5d7ac26af9467715b4eca2d462eb96187e5923faea3346d7471260cbdc49b5ce',
 'control_page.blood': '2067e7e49941e2718e89152d59c0377ac4027dac90acfb6b66132ba3c8a93861',
 'control_permissions.blood': '829a6a76ae6a167c0574784cd299377124e8de91ea47f6787ea0a246098f091f',
 'control_profile.blood': 'd229b06131a62f8107ca3d4d001bbc567523c2257c122c733eac5a96fcf79783',
 'control_pwa.blood': '0a6c9e9f0d464afd8b2886206c9ed178abea502e686aa38e97cabc3fe4687c9e',
 'control_screens.blood': 'f5c957ef5a28699b05fb0a7b5ddebbb311ebe4e2f329bf0027912f22b2d195f5',
 'control_script.blood': '4923342ef49ae679c0ab6613c44a50be6e5ebcd78e9b1f29b95240c5b0437d4a',
 'control_storage.blood': 'a05da294f6e0e1c53684797df939cc8f9e113fd6902b61b9042bba147a61203b',
 'control_sync.blood': '3597609313804819e1a68c9bb5a2e65df50a4d6197b35c0f24c5b87eac18eea5',
 'control_targets.blood': '885609d665e37268b8da55a61c9553e9c19211d2b16fed7254d836fd84744450',
 'control_touch.blood': '935856ef3644ad3f65a96cc68dfdbad206edb039a83f75af51aaae6448e04d7f',
 'control_validate.blood': '9e1b7d95f5377d6de27a19a73d10bcad8d1b2190b0eeecee1a506ad205707cf5',
 'control_window.blood': '975b7725968bc314fe298e999729574cc36cfff577b8a9a41954b0cb397d9f35',
 'control_windows.blood': 'b3b512e249b5de9123d77a6af97f5087140dd4293019681cec107faf6735e971',
 'decode_images.blood': 'b8edc164414faf55627f3ef16bc0d2673a00b779637aa0203cb94479c47b686f',
 'doctor.blood': 'fb6a0a67ca98d92e43b8d8ce26e94b169d3696e7f818231e44ab212daf74f8ed',
 'job.blood': '18a5824e0e2fddea693559798055e80c09af30c7ca79a040f2c5d0fa86d20cad',
 'main.blood': '88047146764226c8bf595bb16222f30825ada24447bcb2662b4dc2cda9b585c7',
 'mcp.blood': 'd6999199fff1649d13a246ca4c2891fbbc37b6db7da644c56fbb9da4f7be2bfb',
 'mcp_long.blood': 'b11961dae96d2f339919dcc9722e13d6e839a636cb0c7ad00b8f30bf3b588c6f',
 'mcp_rpc.blood': 'a79deaf59eb43db8b547f6bf666ef21e886aae88089428b404839d4507cc5520',
 'package.blood': 'd2792ced719511be62c1c6cadaa066a32e391caca568146c63c3009d3cfec421',
 'pool.blood': '90bb97b01d78fd7f436c29b67161680232ba9d50eb2bac43c0a580ef6f3a8c4d',
 'pool_payload.blood': '55905beab2f2181a9151dba389d10431ca5e8240e9ecf2c560f0820636f6b5d6',
 'reference.blood': '33e252a15ac5d8dae52bf8575002a96211ad05ab7d5688879e14fce0620629d9',
 'render.blood': '83031cb829bee574c4af5fc2f44823e8cce54bf1cbfb4b04241e4c6e3af6e098',
 'render_bundle.blood': '901a7b28167699489938f09ded68f05d72dc9dc6289b0a4939f2198fac04be15',
 'render_pdf.blood': 'de32b19a4559d0d1339d1ad36b755a344f77cba9c22006affd0864408012468c',
 'render_png.blood': '9ca91cc823879173179d124ff9dc4d2f1b2cc8cad60b44f9a721193b2977d63f',
 'script.blood': 'e4d7277dfacc518e03d3a1347027ab0a3f7da4af41741b034c751986bd2de69c',
 'script_save.blood': '4c61a3658bafe9647ae7de03245476caa488f5e76db762b85c8c598195d1680f',
 'serve.blood': '963437990fbed1c414172f8ea59c6eaa3f3f8b3b821f6261d204854b3a57b3db',
 'serve_config.blood': '89b94b63c7a2275d44b3f2745abc7e43e311ae9bd088070f48c8d0e95d086d33',
 'serve_docs.blood': '7a8ed25e6648628c87a45701a50eea7d1812f3096f388a72e105464e3313eda0',
 'serve_http.blood': '9c8184126347a0289c7a36641518b9cddf80c3e0a2f7460953ee0d4013e4bb72',
 'serve_pressure.blood': 'cb318933d852841017326e1af54a46f16a92724f57a1ae80ba25c259d7eb57c2',
 'serve_session.blood': 'ab819e494ddb5b8ada64ee89338bd848a6750b629fc3ee83a7bcf2b6656bbfc6',
 'tools.blood': '121ecb4fb03a60238cca91bd261f5a3bc37b010cb5b35d14b7146ebd04b29135',
 'tools_elements.blood': '957e9e3499164b41cc52f90e67922fda96c8e9398507b52bc9e85a71b4e2c553',
 'tools_front.blood': '7c2f0a12534bc56a76327c78f224f36711de32cbc20968cf5b099a2426a6f3a0',
 'tools_page.blood': '9c1a05b3974fc6a5d84acbf79a17d1d4392f24b1d9ceaa33e65b743d7d42c45c',
 'update_notice.blood': '0826feaf6babe42be6743243e6e3b926b4d0cb865ab50ed7e4b71a8fbfe2e5a3',
 'webdriver.blood': 'fc5a462021a4e895b6fc71f0c414873d393860bee92eb27bff23fa18edfa84f4',
 'webdriver_auth.blood': '69e1e17680fef0a75595bfc4ee6d8f5653a2a959c48f35f9f95bfadd281c9e8a',
 'webdriver_bridge.blood': '04abbbbe540b43c9fbf52e17ee793bc8f36f9d8e69b0e778d7f35dd347cb289e',
 'webdriver_dialog.blood': 'dcc4d705875761f99ce6b0dbff00fe0a3dd834039b99f68e83577cfa7e3a4718',
 'webdriver_identity.blood': 'c4b8f64d4a46f7f7024e983dd00b89ac45105e2e2f2d0270d0a5437fc43a4494',
 'webdriver_service.blood': '4e000ee5372949f822b41d3577f0d41155632a79ac4bc82650c2410707b3bb93',
 'webdriver_session.blood': '35da466f175b9944ce209740c4ae33fdad8c5811d5913e42161a48ad6e45d399',
 'webdriver_shaping.blood': '1942910bffd5d6df582886c9c66d729df954308729d3551bec0b57b6b62d8cbe',
 'webdriver_storage.blood': '417f599f5c3e2cd32b03be1bebe59a41ec492581d402629348d7a2c1856e2c4a',
 'worker.blood': '28d3fb9fadc72f95eb9f3e20e96c320217264cd1a2f3552536e601901424e004',
 'worker_session.blood': 'adc475839dc4cd633c2179b47433436311cf1a110bf626c5daf68fa2c9e77ea6',
}
actual={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in (src/'pkg/app').glob('*.blood') if not f.stem.endswith('_tests')}
if actual!=expected:sys.exit('CDP profile generator needs review for this revision')
from pathlib import Path
import re,shutil,collections,json

if not dst.exists():
 dst.mkdir()
 for file in ['workspace.blood','package.lock','LICENSE','THIRD-PARTY.md','UNICODE-LICENSE.txt']:shutil.copy2(src/file,dst/file)
 shutil.copytree(src/'pkg',dst/'pkg')
 if (src/'.blood/pkgs').exists():shutil.copytree(src/'.blood/pkgs',dst/'.blood/pkgs')
 (dst/'workspace.blood').write_text(re.sub(r'members: \[.*?\]', 'members: ["pkg/*"]',(src/'workspace.blood').read_text(),flags=re.S))
app=dst/'pkg/app'
for f in app.glob('*.blood'):f.unlink()
def cut(s,*ranges,change={}):
 return ''.join(change.get(i,l.rstrip('\n'))+'\n' for i,l in enumerate(s.splitlines(True),1) if not any(lo<=i<=hi for lo,hi in ranges))
# Remove CDP-only diagnostics in the pipe profile. Original line numbers
# are checked by the per-file digests above. Browser-side DOM and role
# computation used by page scripts are independent of the CDP AX endpoint.
def edit(name,s):
 if name=='cdp_nav':return cut(s,(95,95),(177,177))
 if name=='cdp_dom':return cut(s,(365,367),(437,455)).replace(' | "DOM.markUndoableState"','')
 if name=='cdp_runtime':return cut(s,(446,446))
 if name=='cdp_session':return cut(s,(309,312))
 if name=='cdp_net':return s.replace('c.trace.on || c.driver.session','c.driver.session')
 if name=='control_sync':return cut(s,(36,36))
 if name=='cdp_page':
  s=s.replace('cover: Coverage { used: Set.new() }, trace: Trace { events: std.bytes.Bytes.new(), before: Map.new() }, ','')
  s=s.replace(' || c.trace.on && c.trace.session == n','')
 if name=='main':return s.replace('cdp_serve(move cfg)?','serve_profile(move cfg,"")?')
 if name=='cdp_front':return cut(s,(659,668),(283,283),(286,286),(329,329),(515,515),(698,703),(732,732),(526,526),(528,541),(717,721),(828,828),(832,832),(835,845),(850,850),(891,898),(925,929),(959,975),(977,977),change={722:'            if peer < f.peers.len() && f.peers[peer].fd >= 0 {',901:'    let env: Vec<str> = []',949:'        let fd:i32 = 3',951:'        p.out = 4'})
 if name=='cdp_target':return cut(s,(345,356),(51,51),(121,121),(128,128),(200,203),(367,377),change={75:'    let page = f.cfg.page.clone()'})
 if name=='cdp_download':return cut(s,(148,148),(170,170))
 if name=='cdp_frames':return cut(s,(244,244))
 if name=='cdp_page':return cut(s,(41,42),(81,82),(127,127),(187,187),(429,436),(662,662),(677,682),(726,729),(731,732),(265,265),(269,269),(275,275),(328,337),(414,415),(425,425),(635,640),(649,657),change={634:'    if f[0] == FRAME_TOOL || f[0] == FRAME_DRIVER { c.damaged = true; return }'})
 if name=='cdp_commands':return cut(s,(9,10),(14,18),(24,24),(34,34),(57,60))
 return s
rx=re.compile(r'(?m)^(?:(?://[^\n]*|@[^\n]*)\n)*(?:(?:(?:pub|priv) )?(?:linear |shareable extern )?(fn|const|struct|enum|layer|service) (\w+(?:\.\w+)?)|test ")')
func=set();units={};idx=collections.defaultdict(list)
for f in sorted((src/'pkg/app').glob('*.blood')):
 if f.stem.endswith('_tests') or f.stem=='package':continue
 s=edit(f.stem,f.read_text())
 ms=list(rx.finditer(s))
 for j,m in enumerate(ms):
  kind,key=m.groups()
  if not key:continue
  if kind=="fn" and "." not in key:func.add(key)
  uid=f.name,j
  units[uid]=s[m.start():ms[j+1].start() if j+1<len(ms) else len(s)].rstrip()+'\n'
  idx[key.split('.')[0]].append(uid)
parents={};live=set();queue=['sync_network','main','Sys','Replies','VERSION']
while queue:
 k=queue.pop()
 for uid in idx.pop(k,[]):
  live.add(uid)
  s=re.sub(r'(?m)^\s*//.*','',units[uid])
  deps=(set(re.findall(r'(?<!\.)\b\w+\b',s))&idx.keys())-func
  deps|=set(re.findall(r'(?<!\.)\b(\w+)(?=\(|<)',s))&func&idx.keys()
  for x in deps:parents.setdefault(x,(k,uid[0]))
  queue.extend(deps)
groups=collections.defaultdict(list)
for uid,s in units.items():
 if uid in live:groups[uid[0]].append(s)
for path,b in groups.items():(app/path).write_text('namespace app\n\n'+'\n'.join(b))
dep=(src/'pkg/app/package.blood').read_text()
for p in ['extract','print']:
 if not any(re.search(r'\b'+p+r'\.\w+\(',units[u]) for u in live):dep=dep.replace('Dep { name: "'+p+'" }, ','')
(app/'package.blood').write_text(dep)
print('kept',len(live),'of',len(units),'units',len(groups),'files',dep.splitlines()[-4])
print(' '.join(sorted(k for k in groups if not k.startswith('cdp'))))

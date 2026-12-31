import UIKit
import Capacitor
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = GameViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// On a 120 Hz screen the page may draw 120 pictures a second: WebKit holds it at 60 unless this preference is off.
class GameViewController: CAPBridgeViewController {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        let list = NSSelectorFromString("_features"), set = NSSelectorFromString("_setEnabled:forFeature:")
        let cls: AnyObject = WKPreferences.self
        guard UIScreen.main.maximumFramesPerSecond > 60, cls.responds(to: list), config.preferences.responds(to: set),
              let features = cls.perform(list)?.takeUnretainedValue() as? [NSObject],
              let imp = config.preferences.method(for: set) else { return config }
        typealias Setter = @convention(c) (AnyObject, Selector, Bool, AnyObject) -> Void
        let setter = unsafeBitCast(imp, to: Setter.self)
        for f in features where f.responds(to: NSSelectorFromString("key")) {
            if (f.value(forKey: "key") as? String) == "PreferPageRenderingUpdatesNear60FPSEnabled" { setter(config.preferences, set, false, f) }
        }
        return config
    }
}

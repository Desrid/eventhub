<?php

declare(strict_types=1);

namespace App;

use Symfony\Bundle\FrameworkBundle\Kernel\MicroKernelTrait;
use Symfony\Component\HttpKernel\Kernel as BaseKernel;
use Symfony\Component\DependencyInjection\Loader\Configurator\ContainerConfigurator;
use Symfony\Component\Routing\Loader\Configurator\RoutingConfigurator;

final class Kernel extends BaseKernel
{
    use MicroKernelTrait;
    public function registerBundles(): iterable
    {
        yield new \Symfony\Bundle\FrameworkBundle\FrameworkBundle();
    }
    protected function configureContainer(ContainerConfigurator $container): void
    {
        $container->extension('framework', ['secret' => getenv('APP_SECRET') ?: 'local-development-only', 'http_method_override' => false, 'handle_all_throwables' => true]);
        $container->services()->set(ApiController::class)->public();
    }
    protected function configureRoutes(RoutingConfigurator $routes): void
    {
        $routes->add('api', '/{path}')->controller([ApiController::class,'handle'])->requirements(['path' => '.*']);
    }
}
